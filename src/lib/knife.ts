// 칼·가위 연마 서비스의 품목과 가격.
// 가격은 칼가는곳(칼 연마 플랫폼)이 공개한 연마 가격표를 기준으로 했다. 바꿀 때는 이 파일만 고치면 된다.
// 서버가 주문을 만들 때도 이 표로 금액을 다시 계산하므로, 화면에서 보낸 금액은 믿지 않는다.

import type { OrderItem } from "@/lib/domain";

export interface KnifeItem {
  code: string;
  label: string;
  /** 고르는 기준 (날 길이, 예시) */
  hint: string;
  price: number;
  /** 실물을 보고 견적을 내야 하는 품목. 가격은 최소 금액 */
  quote?: boolean;
}

export const KNIFE_ITEMS: KnifeItem[] = [
  { code: "scissors", label: "일반 가위", hint: "주방가위·사무용 가위", price: 2000 },
  { code: "small", label: "소형칼", hint: "날 길이 10cm 이하 · 과도 등", price: 3000 },
  { code: "medium", label: "중형칼", hint: "날 길이 20cm 이하 · 식칼·산토쿠 등", price: 6000 },
  { code: "large", label: "대형칼", hint: "날 길이 20cm 넘음 · 셰프나이프·회칼 등", price: 8000 },
];

/** 칼 상태. 기본 연마로 어려우면 작업 전에 추가 금액을 알리고 동의를 받는다 */
export const KNIFE_CONDITIONS = ["날에 이가 빠졌어요", "녹이 슬었어요", "칼끝이 부러졌어요", "날이 휘었어요"] as const;

/** 연마 최소 금액. 품목 합계가 이보다 적어도 이 금액을 받는다 (소형칼 6개까지 2만 원, 7개면 21,000원) */
export const KNIFE_MIN_SUBTOTAL = 20000;

/** 수거·배송비 (주문 한 건당) */
export const KNIFE_DELIVERY_FEE = 10000;

/** 한 번에 맡길 수 있는 최대 개수 */
export const KNIFE_MAX_QTY = 20;

export interface KnifeQuote {
  items: OrderItem[];
  /** 품목별 금액의 합 */
  itemsTotal: number;
  /** 연마 금액 = max(품목 합계, 최소 금액) */
  subtotal: number;
  /** 최소 금액을 맞추느라 더한 금액 (0이면 해당 없음) */
  minTopUp: number;
  deliveryFee: number;
  total: number;
  /** 실물 확인이 필요한 품목이 있는지. 있으면 견적 확인 후 입금한다 */
  needsQuote: boolean;
  count: number;
}

/** 품목별 개수로 금액을 계산한다. 모르는 품목과 0개 이하는 버린다 */
export function knifeQuote(qty: Record<string, number>): KnifeQuote {
  const items: OrderItem[] = [];
  for (const it of KNIFE_ITEMS) {
    const n = Math.floor(Number(qty[it.code] ?? 0));
    if (!Number.isFinite(n) || n <= 0) continue;
    items.push({ code: it.code, label: it.label, qty: n, unitPrice: it.price, quote: !!it.quote });
  }
  const itemsTotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = count ? Math.max(itemsTotal, KNIFE_MIN_SUBTOTAL) : 0;
  const deliveryFee = count ? KNIFE_DELIVERY_FEE : 0;
  return {
    items,
    itemsTotal,
    subtotal,
    minTopUp: subtotal - itemsTotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    needsQuote: items.some((i) => i.quote),
    count,
  };
}

/** "중형칼 2개 · 일반 가위 1개" */
export function knifeSummary(items: Pick<OrderItem, "label" | "qty">[]): string {
  return items.map((i) => `${i.label} ${i.qty}개`).join(" · ");
}

/** 칼갈이 최소 결제 금액 (연마 최소 금액 + 수거·배송비) */
export const KNIFE_MIN_TOTAL = KNIFE_MIN_SUBTOTAL + KNIFE_DELIVERY_FEE;

/** 저장된 주문의 품목으로 연마 최소 금액 맞춤분을 다시 계산한다 (예전 주문은 0) */
export function knifeTopUp(order: { items: Pick<OrderItem, "unitPrice" | "qty">[]; deliveryFee: number; price: number | null }): number {
  if (!order.items.length || order.price == null) return 0;
  const itemsTotal = order.items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
  return Math.max(0, Math.min(order.price - itemsTotal - order.deliveryFee, KNIFE_MIN_SUBTOTAL - itemsTotal));
}
