import { describe, expect, it } from "vitest";
import { customerStatusLabel, inWarranty, type Order } from "@/lib/domain";
import { easyStatus, easySteps } from "@/lib/easyStatus";
import { KNIFE_DELIVERY_FEE, KNIFE_MAX_QTY, knifeQuote, knifeSummary, knifeTopUp } from "@/lib/knife";
import { simpleMessage, smsText } from "@/lib/messages";
import { orderVars } from "@/lib/notify";
import { buildKnifeOrder, RuleError, type KnifeOrderInput } from "@/lib/orderRules";

const input = (over: Partial<KnifeOrderInput> = {}): KnifeOrderInput => ({
  qty: { medium: 2, scissors: 1 },
  conditions: [],
  memo: null,
  dong: "215",
  ho: "1203",
  phone: "010-1234-5678",
  packagingAgreed: true,
  ...over,
});

describe("칼 연마 금액", () => {
  it("연마 금액은 최소 2만 원, 수거·배송비 1만 원은 따로", () => {
    const q = knifeQuote({ medium: 2, scissors: 1 });
    expect(q.itemsTotal).toBe(6000 * 2 + 2000);
    expect(q.subtotal).toBe(20000);
    expect(q.minTopUp).toBe(6000);
    expect(q.deliveryFee).toBe(KNIFE_DELIVERY_FEE);
    expect(KNIFE_DELIVERY_FEE).toBe(10000);
    expect(q.total).toBe(30000);
    expect(q.count).toBe(3);
    expect(q.needsQuote).toBe(false);
  });

  it("소형칼 1~6개는 2만 원, 7개는 21,000원 (+ 수거·배송비)", () => {
    expect(knifeQuote({ small: 1 }).total).toBe(30000);
    expect(knifeQuote({ small: 6 }).subtotal).toBe(20000);
    expect(knifeQuote({ small: 7 }).subtotal).toBe(21000);
    expect(knifeQuote({ small: 7 }).minTopUp).toBe(0);
    expect(knifeQuote({ small: 7 }).total).toBe(31000);
  });

  it("중식도·정육도·특수 도구는 받지 않는다", () => {
    expect(knifeQuote({ chinese: 1, butcher: 1, special: 1 }).count).toBe(0);
  });

  it("저장된 주문에서 최소 금액 맞춤분을 다시 계산한다", () => {
    expect(knifeTopUp({ items: [{ unitPrice: 3000, qty: 1 }], deliveryFee: 10000, price: 30000 })).toBe(17000);
    expect(knifeTopUp({ items: [{ unitPrice: 3000, qty: 7 }], deliveryFee: 10000, price: 31000 })).toBe(0);
    expect(knifeTopUp({ items: [{ unitPrice: 6000, qty: 2 }], deliveryFee: 10000, price: 22000 })).toBe(0);
  });

  it("아무것도 고르지 않으면 수거·배송비도 없다", () => {
    expect(knifeQuote({}).total).toBe(0);
  });

  it("모르는 품목, 0개 이하, 숫자가 아닌 값은 버린다", () => {
    const q = knifeQuote({ hacked: 5, small: -1, large: Number.NaN, medium: 1.7 });
    expect(q.items.map((i) => [i.code, i.qty])).toEqual([["medium", 1]]);
  });

  it("요약 이름을 만든다", () => {
    expect(knifeSummary(knifeQuote({ medium: 2, scissors: 1 }).items)).toBe("일반 가위 1개 · 중형칼 2개");
  });
});

describe("칼 연마 주문 만들기", () => {
  it("가격이 정해진 품목만 있으면 바로 입금 대기", () => {
    const o = buildKnifeOrder(input(), "c1");
    expect(o.category).toBe("knife");
    expect(o.status).toBe("PAYMENT_PENDING");
    expect(o.price).toBe(30000);
    expect(o.deliveryFee).toBe(10000);
    expect(o.items).toHaveLength(2);
    expect(o.modelId).toBeNull();
  });

  it("칼 상태는 정해진 것만 남긴다", () => {
    const o = buildKnifeOrder(input({ conditions: ["녹이 슬었어요", "<script>"] }), "c1");
    expect(o.symptoms).toEqual(["녹이 슬었어요"]);
  });

  it("하나도 고르지 않거나 너무 많으면 거절한다", () => {
    expect(() => buildKnifeOrder(input({ qty: {} }), "c1")).toThrow(RuleError);
    expect(() => buildKnifeOrder(input({ qty: { small: KNIFE_MAX_QTY + 1 } }), "c1")).toThrow(/까지/);
  });

  it("포장 동의와 연락처가 필요하다", () => {
    expect(() => buildKnifeOrder(input({ packagingAgreed: false }), "c1")).toThrow(/포장/);
    expect(() => buildKnifeOrder(input({ phone: "123" }), "c1")).toThrow(/연락처/);
  });
});

const knifeOrder = (over: Partial<Order> = {}): Order => ({
  ...buildKnifeOrder(input(), "c1"),
  partnerId: null,
  id: "o9",
  discount: 0,
  couponId: null,
  orderNo: "PR-261204-01",
  accessToken: "AbCdEfGhIjKl",
  depositorName: null,
  paidAt: null,
  pickupDate: null,
  deliveryDate: "2026-12-05",
  deliveredAt: null,
  refunded: false,
  createdAt: "2026-12-04T00:00:00Z",
  updatedAt: "2026-12-04T00:00:00Z",
  ...over,
});

describe("칼 연마 안내 문장", () => {
  it("상태 이름과 쉬운 화면이 칼에 맞는 말을 쓴다", () => {
    expect(customerStatusLabel("REPAIRING", "knife")).toBe("칼 연마 중");
    expect(customerStatusLabel("REPAIRING", "robot")).toBe("배터리 교체 중");
    expect(easySteps("knife")[2]).toBe("칼 연마");
    expect(easyStatus(knifeOrder({ status: "REPAIRING" })).headline).toContain("칼");
  });

  it("칼 연마는 보증이 없다", () => {
    const done = knifeOrder({ status: "DELIVERED", deliveredAt: new Date().toISOString() });
    expect(inWarranty(done)).toBe(false);
    expect(easyStatus(done).todo).toBeNull();
    const m = simpleMessage("DELIVERED", orderVars(done));
    expect(m?.lines.join(" ")).not.toContain("보증");
  });

  it("문자에 배터리라는 말이 나오지 않는다", () => {
    const o = knifeOrder({ status: "DELIVERY_SCHEDULED" });
    for (const e of ["ORDER_RECEIVED", "PICKED_UP", "DELIVERY_SCHEDULED", "RETURN_SCHEDULED", "DELIVERED"] as const) {
      expect(smsText(e, orderVars(o))).not.toContain("배터리를");
      expect(simpleMessage(e, orderVars(o))?.title).not.toContain("배터리");
    }
    expect(simpleMessage("DELIVERY_SCHEDULED", orderVars(o))?.title).toBe("칼 연마가 끝났어요");
  });
});
