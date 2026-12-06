"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { encryptDoorCode } from "@/lib/crypto";
import { checkNewPin, LoginError } from "@/lib/loginRules";
import { normalizePhone } from "@/lib/orderRules";
import { hashPin, verifyPin } from "@/lib/pin";
import { getStore } from "@/lib/store";
import { isUnitTaken } from "@/lib/store/types";
import { samePhone } from "@/lib/accounts";
import { isValidPhone } from "@/lib/phone";

export interface ProfileState {
  ok?: string;
  error?: string;
}

export async function saveProfile(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const session = await getSession();
  if (!session) return { error: "로그인이 필요해요." };
  const name = String(formData.get("name") ?? "").trim().slice(0, 20);
  const phone = String(formData.get("phone") ?? "").trim();
  const door = String(formData.get("door") ?? "").trim();
  if (door.length > 30) return { error: "공동현관 비밀번호가 너무 길어요." };
  // 휴대폰 번호는 로그인에 쓰므로 비울 수 없고, 같은 세대의 다른 가족과 겹치면 안 된다
  if (!isValidPhone(phone)) return { error: "휴대폰 번호를 010-1234-5678처럼 적어 주세요. 로그인할 때 써요." };
  const store = getStore();
  const me = session.customer;
  const family = await store.listCustomersByUnit(me.dong, me.ho);
  if (family.some((x) => x.id !== me.id && samePhone(x.phone, phone))) return { error: "같은 세대의 다른 가족이 이미 이 번호로 가입했어요." };
  try {
    await store.updateCustomer(session.userId, {
      name: name || null,
      phone: normalizePhone(phone),
      // 비워 두면 기존 비밀번호를 그대로 둔다
      ...(door ? { doorCodeEnc: encryptDoorCode(door) } : {}),
    });
  } catch (e) {
    if (isUnitTaken(e)) return { error: "같은 세대의 다른 가족이 이미 이 번호로 가입했어요." };
    throw e;
  }
  revalidatePath("/me");
  return { ok: "저장했어요." };
}

export async function changePin(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const session = await getSession();
  if (!session) return { error: "로그인이 필요해요." };
  const current = String(formData.get("current") ?? "");
  const pin = String(formData.get("pin") ?? "");
  try {
    if (!verifyPin(current, session.customer.pinHash)) return { error: "지금 비밀번호가 맞지 않아요." };
    checkNewPin(pin, String(formData.get("pin2") ?? ""));
  } catch (e) {
    if (e instanceof LoginError) return { error: e.message };
    throw e;
  }
  await getStore().updateCustomer(session.userId, { pinHash: hashPin(pin), failedCount: 0, lockedUntil: null });
  return { ok: "비밀번호를 바꿨어요." };
}
