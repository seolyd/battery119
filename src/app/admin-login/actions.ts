"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { adminCredentials, clearSession, clientIp, setSession } from "@/lib/auth";
import { IP_MAX_FAILS_PER_HOUR } from "@/lib/loginRules";
import { phoneDigits } from "@/lib/phone";
import { adminSession } from "@/lib/session";
import { getStore } from "@/lib/store";

/** 비밀번호가 짧아서, 어느 곳에서 시도하든 합쳐서 1시간에 이만큼 틀리면 1시간 동안 막는다 */
const ADMIN_MAX_FAILS_PER_HOUR = 10;
const ALL_KEY = "admin-login:all";

const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export async function adminLogin(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const cred = adminCredentials();
  if (!cred) return { error: "관리자 번호·비밀번호(ADMIN_PHONE, ADMIN_PIN)가 설정되지 않았어요." };
  const store = getStore();
  const ip = await clientIp();
  const since = new Date(Date.now() - 3600_000).toISOString();
  const [ipFails, allFails] = await Promise.all([store.countLoginFailures(ip, since), store.countLoginFailures(ALL_KEY, since)]);
  if (ipFails >= IP_MAX_FAILS_PER_HOUR || allFails >= ADMIN_MAX_FAILS_PER_HOUR) return { error: "시도가 너무 많아요. 1시간 뒤에 다시 시도해 주세요." };

  const phone = phoneDigits(String(form.get("phone") ?? ""));
  const pin = String(form.get("pin") ?? "").trim();
  // 번호와 비밀번호를 모두 비교한 뒤 판단한다 (어느 쪽이 틀렸는지 알려 주지 않는다)
  const ok = [same(phone, cred.phone), same(pin, cred.pin)].every(Boolean);
  if (!ok) {
    await Promise.all([store.recordLoginFailure(ip), store.recordLoginFailure(ALL_KEY)]);
    return { error: "번호나 비밀번호가 맞지 않아요." };
  }
  await setSession(adminSession());
  redirect("/admin");
}

export async function adminLogout() {
  await clearSession();
  redirect("/admin-login");
}
