// 할인 쿠폰: 가입 쿠폰, 친구 초대 쿠폰(초대받은 사람·초대한 사람).
// 휴대폰 인증이 없어서 번호 대신 집(동·호수)을 기준으로 한 번씩만 준다. 규칙은 이 파일에서 테스트한다.

export type CouponKind = "signup" | "invited" | "referrer";

export const COUPON_AMOUNT = 5000;
/** 발급 후 쓸 수 있는 기간 */
export const COUPON_DAYS = 90;
/** 한 사람이 친구 초대로 받을 수 있는 최대 쿠폰 수 */
export const REFERRAL_MAX = 10;
/** 초대 링크로 들어온 뒤 가입까지 기억하는 기간 */
export const REF_COOKIE = "ourdanji_ref";
export const REF_DAYS = 30;

export const COUPON_LABEL: Record<CouponKind, string> = {
  signup: "가입 축하 쿠폰",
  invited: "친구 초대로 가입 쿠폰",
  referrer: "친구 초대 감사 쿠폰",
};

export interface Coupon {
  id: string;
  customerId: string;
  dong: string;
  ho: string;
  kind: CouponKind;
  amount: number;
  /** invited: 초대한 사람 id / referrer: 첫 이용을 마친 친구 id */
  refId: string | null;
  orderId: string | null;
  usedAt: string | null;
  expiresAt: string;
  createdAt: string;
}

export type NewCoupon = Omit<Coupon, "id" | "orderId" | "usedAt" | "createdAt">;

export interface Unit {
  id: string;
  dong: string;
  ho: string;
}

const sameUnit = (a: { dong: string; ho: string }, b: { dong: string; ho: string }) => a.dong === b.dong && a.ho === b.ho;

export function expiresFrom(now: Date): string {
  return new Date(now.getTime() + COUPON_DAYS * 86400_000).toISOString();
}

/**
 * 가입할 때 줄 쿠폰.
 * - 가입 쿠폰은 집마다 한 번.
 * - 초대 링크로 왔고, 초대한 사람이 다른 집이면 초대 쿠폰도 (이것도 집마다 한 번).
 */
export function couponsOnSignup(customer: Unit, unitCoupons: Coupon[], referrer: Unit | null, now: Date = new Date()): NewCoupon[] {
  const out: NewCoupon[] = [];
  const base = { customerId: customer.id, dong: customer.dong, ho: customer.ho, amount: COUPON_AMOUNT, expiresAt: expiresFrom(now) };
  if (!unitCoupons.some((c) => c.kind === "signup")) out.push({ ...base, kind: "signup", refId: null });
  if (referrer && referrer.id !== customer.id && !sameUnit(referrer, customer) && !unitCoupons.some((c) => c.kind === "invited")) {
    out.push({ ...base, kind: "invited", refId: referrer.id });
  }
  return out;
}

/**
 * 초대받은 친구가 주문을 끝냈을 때 초대한 사람에게 줄 쿠폰. 친구 한 명당 한 번, 최대 REFERRAL_MAX 장.
 * @param invited 친구가 받은 초대 쿠폰 (없으면 null)
 * @param referrerCoupons 초대한 사람이 이미 받은 referrer 쿠폰들
 */
export function couponForReferrer(friendId: string, invited: Coupon | null, referrer: Unit | null, referrerCoupons: Coupon[], now: Date = new Date()): NewCoupon | null {
  if (!invited || !referrer || invited.refId !== referrer.id) return null;
  if (invited.dong === referrer.dong && invited.ho === referrer.ho) return null;
  const mine = referrerCoupons.filter((c) => c.kind === "referrer");
  if (mine.some((c) => c.refId === friendId)) return null;
  if (mine.length >= REFERRAL_MAX) return null;
  return { customerId: referrer.id, dong: referrer.dong, ho: referrer.ho, kind: "referrer", amount: COUPON_AMOUNT, refId: friendId, expiresAt: expiresFrom(now) };
}

export const isUsable = (c: Coupon, now: Date = new Date()) => !c.orderId && !c.usedAt && c.expiresAt > now.toISOString();

/** 주문에 자동으로 쓸 쿠폰: 쓸 수 있는 것 가운데 먼저 끝나는 것 (주문 한 건에 한 장) */
export function pickCoupon(coupons: Coupon[], now: Date = new Date()): Coupon | null {
  return coupons.filter((c) => isUsable(c, now)).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0] ?? null;
}

/** 고객이 실제로 입금할 금액 (할인 후, 0원 아래로는 안 내려간다) */
export function payAmount(o: { price: number | null; discount?: number | null }): number | null {
  if (o.price == null) return null;
  return Math.max(0, o.price - (o.discount ?? 0));
}

// 초대 코드: 헷갈리는 글자(0·O·1·I·L)를 뺀 6자리
const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newRefCode(rand: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)];
  return s;
}
export const cleanRefCode = (v: unknown): string | null => {
  const s = typeof v === "string" ? v.trim().toUpperCase() : "";
  return /^[2-9A-HJKMNP-Z]{6}$/.test(s) ? s : null;
};
