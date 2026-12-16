"use server";

import { issueSignupCoupons } from "@/lib/couponServer";
import { countFromCookie } from "@/lib/trafficServer";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MEMBER_COOKIE } from "@/lib/loginRules";
import { clearSession, clientIp, safeNext, setSession } from "@/lib/auth";
import {
  afterFailure,
  checkNewPin,
  IP_MAX_FAILS_PER_HOUR,
  lockedMinutes,
  LoginError,
  normalizeUnit,
} from "@/lib/loginRules";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { burnPinCheck, hashPin, verifyPin } from "@/lib/pin";
import { customerSession } from "@/lib/session";
import { getStore } from "@/lib/store";
import { isUnitFull, isUnitTaken, MAX_ACCOUNTS_PER_UNIT } from "@/lib/store/types";
import { hasNoPhone, samePhone } from "@/lib/accounts";

export interface AuthState {
  error?: string;
  /** 오류가 나도 입력한 동·호수·번호는 다시 채워 준다 */
  dong?: string;
  ho?: string;
  phone?: string;
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** 한 번 로그인·가입한 브라우저 표시: 다음엔 로그인 화면을 먼저, 처음이면 가입 화면을 먼저 보여 준다 */
async function markMember() {
  (await cookies()).set(MEMBER_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 86400 });
}
const MISMATCH = "동·호수, 휴대폰 번호 또는 비밀번호가 맞지 않아요.";

// 로그인: 동·호수 + 휴대폰 번호 + 비밀번호가 모두 맞아야 한다. (한 세대에 최대 3명, 번호로 구분)
export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const dongIn = str(form, "dong");
  const hoIn = str(form, "ho");
  const phoneIn = str(form, "phone");
  const pin = str(form, "pin");
  const keep = { dong: dongIn, ho: hoIn, phone: phoneIn };
  const store = getStore();
  let uid: string;

  try {
    const ip = await clientIp();
    const since = new Date(Date.now() - 3600_000).toISOString();
    if ((await store.countLoginFailures(ip, since)) >= IP_MAX_FAILS_PER_HOUR) {
      return { ...keep, error: "로그인 시도가 너무 많아요. 1시간 뒤에 다시 시도해 주세요." };
    }
    const { dong, ho } = normalizeUnit(dongIn, hoIn);
    if (!isValidPhone(phoneIn)) return { ...keep, error: "휴대폰 번호를 010-1234-5678처럼 적어 주세요." };
    if (!/^\d{4}$/.test(pin)) return { ...keep, error: "비밀번호 숫자 4자리를 입력해 주세요." };

    const unit = await store.listCustomersByUnit(dong, ho);
    let c = unit.find((x) => samePhone(x.phone, phoneIn)) ?? null;
    // 번호 없이 가입한 예전 계정: 비밀번호가 맞으면 지금 적은 번호를 계정에 등록한다
    let adoptPhone = false;
    if (!c) {
      c = unit.find((x) => hasNoPhone(x) && verifyPin(pin, x.pinHash)) ?? null;
      adoptPhone = !!c;
    }
    if (!c) {
      burnPinCheck(pin);
      await store.recordLoginFailure(ip);
      return { ...keep, error: `${MISMATCH} 처음이시면 '처음이에요'에서 가입해 주세요.` };
    }
    const wait = lockedMinutes(c.lockedUntil);
    if (wait > 0) return { ...keep, error: `비밀번호를 여러 번 틀려서 잠겼어요. ${wait}분 뒤에 다시 시도해 주세요.` };

    if (!adoptPhone && !verifyPin(pin, c.pinHash)) {
      await store.updateCustomer(c.id, afterFailure(c.failedCount));
      await store.recordLoginFailure(ip);
      return { ...keep, error: MISMATCH };
    }
    if (adoptPhone) await store.updateCustomer(c.id, { phone: normalizePhone(phoneIn), failedCount: 0, lockedUntil: null });
    else if (c.failedCount || c.lockedUntil) await store.updateCustomer(c.id, { failedCount: 0, lockedUntil: null });
    uid = c.id;
  } catch (e) {
    if (e instanceof LoginError) return { ...keep, error: e.message };
    console.error("login failed", e);
    return { ...keep, error: "로그인하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  await markMember();
  await setSession(customerSession(uid));
  redirect(safeNext(form.get("next")));
}

export async function signup(_: AuthState, form: FormData): Promise<AuthState> {
  const dongIn = str(form, "dong");
  const hoIn = str(form, "ho");
  const phone = str(form, "phone");
  const keep = { dong: dongIn, ho: hoIn, phone };
  const taken = "이 동·호수에 같은 휴대폰 번호로 이미 가입했어요. 로그인해 주세요. 비밀번호를 모르면 로그인 화면의 '비밀번호를 잊으셨나요?'를 눌러 주세요.";
  const full = `한 세대에 ${MAX_ACCOUNTS_PER_UNIT}명까지 가입할 수 있어요. 이 세대는 이미 ${MAX_ACCOUNTS_PER_UNIT}명이 가입했어요. 가족 계정으로 로그인해 주세요.`;
  let uid: string;
  try {
    const { dong, ho } = normalizeUnit(dongIn, hoIn);
    // 가입 화면엔 확인 칸이 없다 (번호를 보이게 적어서 확인한다)
    checkNewPin(str(form, "pin"), form.has("pin2") ? str(form, "pin2") : str(form, "pin"));
    if (!isValidPhone(phone)) return { ...keep, error: "휴대폰 번호를 010-1234-5678처럼 적어 주세요. 로그인과 진행 상황 알림에 써요." };
    if (form.get("resident") !== "on") return { ...keep, error: "파크리오 입주민인지 확인해 주세요." };
    const store = getStore();
    const unit = await store.listCustomersByUnit(dong, ho);
    if (unit.some((x) => samePhone(x.phone, phone))) return { ...keep, error: taken };
    if (unit.length >= MAX_ACCOUNTS_PER_UNIT) return { ...keep, error: full };
    const c = await store.createCustomer({
      dong,
      ho,
      pinHash: hashPin(str(form, "pin")),
      name: str(form, "name").slice(0, 20) || null,
      phone: normalizePhone(phone),
    });
    uid = c.id;
    await countFromCookie("signup");
    await issueSignupCoupons(c);
  } catch (e) {
    if (e instanceof LoginError) return { ...keep, error: e.message };
    if (isUnitTaken(e)) return { ...keep, error: taken };
    if (isUnitFull(e)) return { ...keep, error: full };
    console.error("signup failed", e);
    return { ...keep, error: "가입하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  await markMember();
  await setSession(customerSession(uid));
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await clearSession();
  redirect("/");
}
