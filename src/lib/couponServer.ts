import "server-only";
import { randomInt } from "node:crypto";
import { cookies } from "next/headers";
import type { Customer, Order } from "@/lib/domain";
import { getStore } from "@/lib/store";
import { notifyReferrerCoupon } from "@/lib/notify";
import { cleanRefCode, couponForReferrer, couponsOnSignup, newRefCode, pickCoupon, REF_COOKIE, type Coupon } from "./coupon";

// 쿠폰 발급·사용. 쿠폰 DB(0016)가 없거나 실패해도 가입·주문은 그대로 되게 오류는 기록만 한다.

/** 가입 직후: 가입 쿠폰, 초대 링크로 왔으면 초대 쿠폰 */
export async function issueSignupCoupons(customer: Customer): Promise<void> {
  try {
    const store = getStore();
    const jar = await cookies();
    const code = cleanRefCode(jar.get(REF_COOKIE)?.value);
    let referrer: Customer | null = null;
    if (code) {
      const ownerId = await store.findRefOwner(code);
      referrer = ownerId ? await store.getCustomer(ownerId) : null;
    }
    const unitCoupons = await store.listCoupons({ unit: { dong: customer.dong, ho: customer.ho } });
    for (const c of couponsOnSignup(customer, unitCoupons, referrer)) await store.createCoupon(c);
  } catch (e) {
    console.error("signup coupon failed", e);
  }
}

/** 주문을 만든 직후: 쓸 수 있는 쿠폰이 있으면 한 장 써서 할인한다. 바뀐 주문을 돌려준다 */
export async function applyCoupon(order: Order): Promise<Order> {
  try {
    const store = getStore();
    const coupon = pickCoupon(await store.listCoupons({ customerId: order.customerId }));
    if (!coupon) return order;
    if (!(await store.claimCoupon(coupon.id, order.id))) return order;
    return await store.updateOrder(order.id, { discount: coupon.amount, couponId: coupon.id });
  } catch (e) {
    console.error("apply coupon failed", e);
    return order;
  }
}

/** 주문이 취소되면 쓴 쿠폰을 돌려준다 */
export async function returnCoupon(order: Order): Promise<void> {
  if (!order.couponId) return;
  try {
    await getStore().releaseCoupon(order.couponId);
  } catch (e) {
    console.error("return coupon failed", e);
  }
}

/** 주문이 배송 완료되면: 초대받아 가입한 고객이면 초대한 사람에게 쿠폰 */
export async function rewardReferrer(order: Order): Promise<void> {
  try {
    const store = getStore();
    const invited = (await store.listCoupons({ customerId: order.customerId, kind: "invited" }))[0] ?? null;
    if (!invited?.refId) return;
    const referrer = await store.getCustomer(invited.refId);
    const given = await store.listCoupons({ customerId: invited.refId, kind: "referrer" });
    const c = couponForReferrer(order.customerId, invited, referrer, given);
    if (!c) return;
    await store.createCoupon(c);
    await notifyReferrerCoupon(c.customerId, c.amount);
  } catch (e) {
    console.error("referrer coupon failed", e);
  }
}

/** 내 쿠폰 (쿠폰 DB가 없으면 빈 목록) */
export async function myCoupons(customerId: string): Promise<Coupon[]> {
  try {
    return await getStore().listCoupons({ customerId });
  } catch {
    return [];
  }
}

/** 내 초대 코드. 없으면 만든다 */
export async function myRefCode(customerId: string): Promise<string | null> {
  try {
    const store = getStore();
    const have = await store.getRefCode(customerId);
    if (have) return have;
    for (let i = 0; i < 5; i++) {
      const code = newRefCode(() => randomInt(0, 1_000_000) / 1_000_000);
      if (await store.createRefCode(customerId, code)) return code;
      const again = await store.getRefCode(customerId);
      if (again) return again;
    }
    return null;
  } catch (e) {
    console.error("ref code failed", e);
    return null;
  }
}

/** 이 브라우저가 초대 링크로 들어왔는지 (초대한 사람이 있는 코드일 때만) */
export async function invitedByCookie(): Promise<boolean> {
  try {
    const code = cleanRefCode((await cookies()).get(REF_COOKIE)?.value);
    return !!code && !!(await getStore().findRefOwner(code));
  } catch {
    return false;
  }
}
