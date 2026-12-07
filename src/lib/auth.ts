import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Customer } from "@/lib/domain";
import { phoneDigits } from "@/lib/phone";
import { decodeSession, encodeSession, SESSION_COOKIE, type SessionPayload } from "@/lib/session";
import { getStore, isDemoMode } from "@/lib/store";

// 로그인: 고객은 동·호수 + 4자리 비밀번호, 운영자는 휴대폰 번호(ADMIN_PHONE) + 비밀번호(ADMIN_PIN)

export interface Session {
  userId: string;
  customer: Customer;
}

async function payload(): Promise<SessionPayload | null> {
  return decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function setSession(p: SessionPayload): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, encodeSession(p), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !isDemoMode(),
    path: "/",
    expires: new Date(p.exp),
  });
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** 로그인한 고객. 운영자 세션이거나 계정이 없어졌으면 null.
 * 한 화면 안에서 여러 번 불러도 DB에는 한 번만 묻는다. */
export const getSession = cache(async (): Promise<Session | null> => {
  const p = await payload();
  if (!p || p.role !== "customer") return null;
  const customer = await getStore().getCustomer(p.uid);
  return customer ? { userId: customer.id, customer } : null;
});

/** 쿠키에 적힌 고객 id (DB 확인 전). 다른 조회를 getSession과 동시에 시작할 때만 쓰고,
 * 결과는 반드시 getSession이 확인된 경우에만 보여 준다. */
export async function sessionCustomerId(): Promise<string | null> {
  const p = await payload();
  return p && p.role === "customer" ? p.uid : null;
}

export async function isAdmin(): Promise<boolean> {
  return (await payload())?.role === "admin";
}

export async function requireUser(next: string): Promise<Session> {
  const s = await getSession();
  if (!s) redirect(`/login?next=${encodeURIComponent(next)}`);
  return s;
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin-login");
}

/** 운영자 로그인 정보: 휴대폰 번호(ADMIN_PHONE) + 비밀번호(ADMIN_PIN).
 * 번호와 비밀번호는 저장소에 남지 않도록 배포 환경 변수에만 둔다.
 * 데모 모드에서 정하지 않았으면 010-0000-0000 / 0000 */
export function adminCredentials(): { phone: string; pin: string } | null {
  const phone = phoneDigits(process.env.ADMIN_PHONE ?? "");
  const pin = (process.env.ADMIN_PIN ?? "").trim();
  if (phone.length >= 9 && pin.length >= 4) return { phone, pin };
  return isDemoMode() ? { phone: "01000000000", pin: "0000" } : null;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

export function safeNext(v: unknown): string {
  return typeof v === "string" && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/admin") ? v : "/";
}
