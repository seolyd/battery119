"use server";

import { applyCoupon } from "@/lib/couponServer";
import { countFromCookie } from "@/lib/trafficServer";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { encryptDoorCode } from "@/lib/crypto";
import { buildKnifeOrder, buildOrder, RuleError, type KnifeOrderInput, type OrderInput, type RuleField } from "@/lib/orderRules";
import type { Customer } from "@/lib/domain";
import type { NewOrder } from "@/lib/store/types";
import { notifyAdminOrder, notifyOrder } from "@/lib/notify";
import { getStore } from "@/lib/store";
import { pickupChoices } from "@/lib/schedule";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { samePhone } from "@/lib/accounts";

export interface SubmitResult {
  error?: string;
  /** 고칠 단계 */
  field?: RuleField;
}

/** 주소(동·호수)는 계정에서 가져온다. 공동현관 비밀번호는 새로 적었을 때만 바꾼다. */
export type WizardInput = Omit<OrderInput, "dong" | "ho"> & { doorCode: string; pickupDate: string };

export async function submitOrder(input: WizardInput): Promise<SubmitResult> {
  return place(input.doorCode, input.pickupDate, async (customer) => {
    const store = getStore();
    const model = input.modelId ? await store.getModel(input.modelId) : null;
    if (input.modelId && !model) throw new RuleError("모델 정보를 찾을 수 없어요. 처음부터 다시 골라 주세요.");
    return buildOrder({ ...input, dong: customer.dong, ho: customer.ho }, model, customer.id);
  });
}

export type KnifeWizardInput = Omit<KnifeOrderInput, "dong" | "ho"> & { doorCode: string; pickupDate: string };

export async function submitKnifeOrder(input: KnifeWizardInput): Promise<SubmitResult> {
  return place(input.doorCode, input.pickupDate, async (customer) => buildKnifeOrder({ ...input, dong: customer.dong, ho: customer.ho }, customer.id));
}

/** 주문을 저장하고 알림을 보낸 뒤 주문 화면으로 보낸다 (배터리·칼 공통) */
async function place(rawDoorCode: string, rawPickupDate: string, build: (customer: Customer) => Promise<NewOrder>): Promise<SubmitResult> {
  const session = await getSession();
  if (!session) return { error: "로그인이 풀렸어요. 다시 로그인한 뒤 신청해 주세요." };
  const { customer } = session;
  const store = getStore();
  const doorCode = (rawDoorCode ?? "").trim();

  let orderId: string;
  try {
    if (!doorCode && !customer.doorCodeEnc) throw new RuleError("공동현관 비밀번호를 적어 주세요.", "pickup");
    if (doorCode.length > 30) throw new RuleError("공동현관 비밀번호가 너무 길어요.", "pickup");
    const draft = await build(customer);
    // 같은 동·호수라도 번호가 다르면 다른 회원이다. 안내는 반드시 신청한 사람 번호로 가게 계정 번호를 쓴다
    if (isValidPhone(customer.phone ?? "")) {
      draft.phone = normalizePhone(customer.phone!);
    } else {
      const family = await store.listCustomersByUnit(customer.dong, customer.ho);
      if (family.some((x) => x.id !== customer.id && samePhone(x.phone, draft.phone)))
        throw new RuleError("같은 집의 다른 가족이 이 번호로 가입했어요. 본인 휴대폰 번호를 적어 주세요.", "pickup");
    }
    // 견적이 필요 없는 신청은 고객이 고른 수거일을 받는다 (견적 신청은 입금할 때 정한다)
    if (draft.status !== "REQUESTED") {
      const choices = pickupChoices(new Date(), await store.listClosedDates());
      if (!choices.includes(rawPickupDate)) throw new RuleError("수거 날짜를 다시 골라 주세요. (낮 12시가 지나면 오늘은 고를 수 없어요)", "pickup");
      draft.pickupDate = rawPickupDate;
    }
    // 쓸 수 있는 쿠폰이 있으면 자동으로 한 장 쓴다
    const order = await applyCoupon(await store.createOrder(draft));
    await store.addEvent({ orderId: order.id, from: null, to: order.status, actor: "customer", note: "신청 접수" });
    await store.updateCustomer(customer.id, {
      phone: draft.phone,
      ...(doorCode ? { doorCodeEnc: encryptDoorCode(doorCode) } : {}),
    });
    orderId = order.id;
    await countFromCookie("order");
    // 알림은 실패해도 신청은 완료된다 (발송 결과는 관리자 주문 상세에 기록)
    await Promise.all([notifyOrder("ORDER_RECEIVED", order), notifyAdminOrder(order)]);
  } catch (e) {
    if (e instanceof RuleError) return { error: e.message, field: e.field };
    console.error("submitOrder failed", e);
    return { error: "신청을 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
  redirect(`/orders/${orderId}?new=1`);
}
