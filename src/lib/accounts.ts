import type { Customer } from "@/lib/domain";
import { isValidPhone, phoneDigits } from "@/lib/phone";
import type { Store } from "@/lib/store/types";

// 한 세대(동·호수)에 최대 3명이 가입하고, 같은 세대 안에서는 휴대폰 번호로 계정을 구분한다.

export function samePhone(a: string | null | undefined, b: string | null | undefined): boolean {
  return !!a && !!b && phoneDigits(a) === phoneDigits(b);
}

/** 번호가 없는 예전 계정 (세대당 한 계정이던 시절에 번호 없이 가입한 경우) */
export function hasNoPhone(c: Customer): boolean {
  return !c.phone || !isValidPhone(c.phone);
}

/** 동·호수·번호가 모두 맞는 계정 */
export async function findAccount(store: Store, dong: string, ho: string, phone: string): Promise<Customer | null> {
  const unit = await store.listCustomersByUnit(dong, ho);
  return unit.find((c) => samePhone(c.phone, phone)) ?? null;
}

/**
 * 비밀번호 재설정용: 번호가 맞는 계정, 없으면 번호 없이 가입한 예전 계정.
 * 예전 계정은 운영자가 본인 확인을 마친 뒤에만 재설정한다.
 */
export async function findAccountForReset(store: Store, dong: string, ho: string, phone: string): Promise<Customer | null> {
  const unit = await store.listCustomersByUnit(dong, ho);
  return unit.find((c) => samePhone(c.phone, phone)) ?? unit.find(hasNoPhone) ?? null;
}
