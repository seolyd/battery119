"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { CUSTOMER_CANCELABLE, inWarranty, PAYMENT_REPORT_NOTE } from "@/lib/domain";
import { notifyAdminPaymentReported } from "@/lib/notify";
import { getStore } from "@/lib/store";
import { returnCoupon } from "@/lib/couponServer";

async function ownOrder(orderId: string) {
  const session = await getSession();
  if (!session) throw new Error("로그인이 필요해요.");
  const order = await getStore().getOrder(orderId);
  if (!order || order.customerId !== session.userId) throw new Error("주문을 찾을 수 없어요.");
  return order;
}

export async function cancelOrder(orderId: string) {
  const order = await ownOrder(orderId);
  if (!CUSTOMER_CANCELABLE.includes(order.status)) throw new Error("수거가 시작된 주문은 카카오톡 상담으로 취소해 주세요.");
  const store = getStore();
  await store.updateOrder(order.id, { status: "CANCELED" });
  await returnCoupon(order);
  await store.addEvent({ orderId: order.id, from: order.status, to: "CANCELED", actor: "customer", note: "고객 취소" });
  revalidatePath(`/orders/${order.id}`);
}

export async function requestAs(orderId: string, formData: FormData) {
  const order = await ownOrder(orderId);
  if (!inWarranty(order)) throw new Error("보증 기간이 지났어요.");
  const note = String(formData.get("note") ?? "").trim().slice(0, 300) || "AS 요청";
  const store = getStore();
  await store.updateOrder(order.id, { status: "AS_REQUESTED" });
  await store.addEvent({ orderId: order.id, from: order.status, to: "AS_REQUESTED", actor: "customer", note });
  revalidatePath(`/orders/${order.id}`);
}

/** 고객이 입금했다고 알린다. 운영자에게 알림을 보내고, 10분 안에 다시 누르면 알림은 한 번만 보낸다 */
export async function reportPayment(orderId: string): Promise<{ ok: boolean; error?: string }> {
  const order = await ownOrder(orderId);
  if (order.status !== "PAYMENT_PENDING") return { ok: false, error: "이미 입금이 확인됐거나 입금할 단계가 아니에요." };
  const store = getStore();
  const recent = (await store.listEvents(order.id)).some(
    (e) => e.note === PAYMENT_REPORT_NOTE && Date.now() - new Date(e.createdAt).getTime() < 10 * 60_000,
  );
  if (!recent) {
    await store.addEvent({ orderId: order.id, from: order.status, to: order.status, actor: "customer", note: PAYMENT_REPORT_NOTE });
    await notifyAdminPaymentReported(order);
  }
  revalidatePath(`/orders/${order.id}`);
  return { ok: true };
}
