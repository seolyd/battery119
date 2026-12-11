import { describe, expect, it } from "vitest";
import {
  cleanRefCode,
  COUPON_AMOUNT,
  couponForReferrer,
  couponsOnSignup,
  isUsable,
  newRefCode,
  payAmount,
  pickCoupon,
  REFERRAL_MAX,
  type Coupon,
} from "@/lib/coupon";

const now = new Date("2026-12-11T00:00:00Z");
const me = { id: "c1", dong: "215", ho: "1203" };
const friend = { id: "c2", dong: "101", ho: "502" };

let n = 0;
const coupon = (over: Partial<Coupon> = {}): Coupon => ({
  id: `k${++n}`,
  customerId: "c1",
  dong: "215",
  ho: "1203",
  kind: "signup",
  amount: COUPON_AMOUNT,
  refId: null,
  orderId: null,
  usedAt: null,
  expiresAt: "2027-03-01T00:00:00Z",
  createdAt: "2026-12-01T00:00:00Z",
  ...over,
});

describe("가입 쿠폰", () => {
  it("처음 가입한 집은 5,000원 쿠폰을 받는다 (90일)", () => {
    const out = couponsOnSignup(me, [], null, now);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ kind: "signup", amount: 5000, customerId: "c1" });
    expect(out[0].expiresAt).toBe("2027-03-11T00:00:00.000Z");
  });

  it("같은 집에서 이미 받았으면 (가족·다시 가입) 주지 않는다", () => {
    expect(couponsOnSignup(me, [coupon({ customerId: "old" })], null, now)).toEqual([]);
  });

  it("초대 링크로 오면 초대 쿠폰도 받는다", () => {
    const out = couponsOnSignup(friend, [], me, now);
    expect(out.map((c) => c.kind)).toEqual(["signup", "invited"]);
    expect(out[1].refId).toBe("c1");
  });

  it("같은 집 사람이 초대하거나 이미 초대 쿠폰을 받은 집이면 초대 쿠폰은 없다", () => {
    expect(couponsOnSignup({ id: "c3", dong: "215", ho: "1203" }, [], me, now).map((c) => c.kind)).toEqual(["signup"]);
    expect(couponsOnSignup(friend, [coupon({ kind: "invited", dong: "101", ho: "502" })], me, now).map((c) => c.kind)).toEqual(["signup"]);
  });
});

describe("초대한 사람 쿠폰", () => {
  const invited = coupon({ customerId: "c2", dong: "101", ho: "502", kind: "invited", refId: "c1" });

  it("친구가 첫 이용을 마치면 초대한 사람이 받는다", () => {
    expect(couponForReferrer("c2", invited, me, [], now)).toMatchObject({ customerId: "c1", kind: "referrer", refId: "c2", amount: 5000 });
  });

  it("같은 친구로는 한 번만, 최대 10장까지", () => {
    expect(couponForReferrer("c2", invited, me, [coupon({ kind: "referrer", refId: "c2" })], now)).toBeNull();
    const ten = Array.from({ length: REFERRAL_MAX }, (_, i) => coupon({ kind: "referrer", refId: `f${i}` }));
    expect(couponForReferrer("c2", invited, me, ten, now)).toBeNull();
  });

  it("초대 쿠폰이 없거나 초대한 사람이 다르면 없다", () => {
    expect(couponForReferrer("c2", null, me, [], now)).toBeNull();
    expect(couponForReferrer("c2", invited, { id: "c9", dong: "300", ho: "301" }, [], now)).toBeNull();
  });
});

describe("쿠폰 쓰기", () => {
  it("쓸 수 있는 것 가운데 먼저 끝나는 쿠폰을 고른다", () => {
    const a = coupon({ expiresAt: "2027-02-01T00:00:00Z" });
    const b = coupon({ expiresAt: "2027-01-01T00:00:00Z" });
    const used = coupon({ expiresAt: "2026-12-20T00:00:00Z", orderId: "o1", usedAt: "2026-12-05T00:00:00Z" });
    const expired = coupon({ expiresAt: "2026-12-10T00:00:00Z" });
    expect(pickCoupon([a, b, used, expired], now)?.id).toBe(b.id);
    expect(isUsable(expired, now)).toBe(false);
    expect(pickCoupon([used, expired], now)).toBeNull();
  });

  it("입금할 금액은 할인 후, 0원 아래로 안 내려간다", () => {
    expect(payAmount({ price: 50000, discount: 5000 })).toBe(45000);
    expect(payAmount({ price: 3000, discount: 5000 })).toBe(0);
    expect(payAmount({ price: null, discount: 5000 })).toBeNull();
    expect(payAmount({ price: 50000, discount: 0 })).toBe(50000);
  });
});

describe("초대 코드", () => {
  it("헷갈리는 글자 없이 6자리", () => {
    for (let i = 0; i < 50; i++) expect(cleanRefCode(newRefCode())).not.toBeNull();
    expect(cleanRefCode("ab2cde")).toBe("AB2CDE");
    expect(cleanRefCode("ABCDE0")).toBeNull();
    expect(cleanRefCode("ABC")).toBeNull();
    expect(cleanRefCode(undefined)).toBeNull();
  });
});
