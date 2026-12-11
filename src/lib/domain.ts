// 우리단지 생활케어의 핵심 도메인 타입과 주문 상태 규칙.

/** 배터리 모델 목록의 종류 */
export type Category = "cordless" | "robot";

/** 주문 종류. 배터리 교체 두 가지와 칼·가위 연마 */
export type OrderKind = Category | "knife";

export const CATEGORY_LABEL: Record<OrderKind, string> = {
  cordless: "무선청소기",
  robot: "로봇청소기",
  knife: "칼갈이",
};

/** 주문 종류별로 고객에게 쓰는 말 */
export interface KindWords {
  /** "배터리 교체" / "칼 연마" */
  work: string;
  /** 작업 중일 때 한 문장 */
  doing: string;
  /** 작업이 끝났을 때 알림 제목 */
  done: string;
  /** 작업할 수 없을 때 */
  cannot: string;
  /** 견적 전 확인하는 대상 */
  check: string;
}

export function kindWords(kind: OrderKind): KindWords {
  return kind === "knife"
    ? { work: "칼 연마", doing: "칼을 날카롭게 갈고 있어요", done: "칼 연마가 끝났어요", cannot: "이 칼은 갈 수 없어요", check: "칼 상태를" }
    : { work: "배터리 교체", doing: "배터리를 새로 바꾸고 있어요", done: "배터리 교체가 끝났어요", cannot: "이 제품은 배터리를 바꿀 수 없어요", check: "모델을" };
}

/** 칼 연마처럼 여러 개를 맡기는 주문의 품목 */
export interface OrderItem {
  code: string;
  label: string;
  qty: number;
  unitPrice: number;
  /** 실물 확인 후 견적 품목 (unitPrice는 최소 금액) */
  quote?: boolean;
}

export interface ModelOption {
  label: string;
  partnerCost: number;
  price: number;
}

export interface Model {
  id: string;
  category: Category;
  brand: string;
  /** 상품 이름 (여러 모델에 맞는 배터리면 묶음 이름) */
  name: string;
  /** 이 배터리가 맞는 개별 모델들. 고객은 이 중 하나를 고른다. 비어 있으면 name 하나뿐 */
  variants: string[];
  partnerId: string | null;
  /** 옵션이 없을 때의 업체 원가 / 판매가. 옵션이 있으면 첫 옵션 값과 같다. */
  partnerCost: number;
  price: number;
  options: ModelOption[];
  /** 보호회로 교체가 필요할 때 추가 금액 (진단 후 안내) */
  protectCircuitFee: number | null;
  active: boolean;
  sourceUrl: string | null;
}

export interface Partner {
  id: string;
  name: string;
  region: string;
  contact: string | null;
}

/** 고객 계정. 한 세대(동·호수)에 최대 3명, 같은 세대 안에서는 휴대폰 번호로 구분한다 */
export interface Customer {
  id: string;
  name: string | null;
  phone: string | null;
  dong: string;
  ho: string;
  /** 4자리 비밀번호의 scrypt 해시 */
  pinHash: string;
  /** 연속으로 틀린 횟수와 잠금 해제 시각 */
  failedCount: number;
  lockedUntil: string | null;
  /** 암호화된 공동현관 비밀번호 */
  doorCodeEnc: string | null;
  /** 카카오톡 채널에 말을 걸어 와서 운영자가 "카톡 연결됨"으로 표시한 시각 */
  kakaoLinkedAt: string | null;
  createdAt: string;
}

export type OrderStatus =
  | "REQUESTED"
  | "PAYMENT_PENDING"
  | "PAID"
  | "PICKED_UP"
  | "AT_PARTNER"
  | "REPAIRING"
  | "QC"
  | "NOT_REPAIRABLE"
  | "DELIVERY_SCHEDULED"
  | "DELIVERED"
  | "AS_REQUESTED"
  | "CANCELED";

export interface Order {
  id: string;
  orderNo: string;
  /** 문자에 넣는 바로가기 링크(/s/코드)의 코드. 로그인 없이 이 주문을 볼 수 있다 */
  accessToken: string;
  customerId: string;
  category: OrderKind;
  brand: string;
  modelId: string | null;
  /** 목록에 없는 모델일 때 고객이 적은 이름, 있으면 모델명 스냅샷 */
  modelName: string;
  optionLabel: string | null;
  symptoms: string[];
  usageAge: string | null;
  memo: string | null;
  /** 칼 연마 품목 (배터리 주문은 빈 배열) */
  items: OrderItem[];
  /** 결제 금액에 들어 있는 수거·배송비 */
  deliveryFee: number;
  /** 고객 결제 금액(할인 전). 목록 밖 모델은 견적 전까지 null */
  price: number | null;
  /** 쿠폰 할인 금액. 입금할 금액은 payAmount(order) */
  discount: number;
  couponId: string | null;
  partnerCost: number | null;
  partnerId: string | null;
  status: OrderStatus;
  dong: string;
  ho: string;
  phone: string;
  packagingAgreedAt: string;
  depositorName: string | null;
  paidAt: string | null;
  pickupDate: string | null;
  deliveryDate: string | null;
  deliveredAt: string | null;
  refunded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderEvent {
  id: string;
  orderId: string;
  from: OrderStatus | null;
  to: OrderStatus;
  actor: "customer" | "admin" | "system";
  note: string | null;
  createdAt: string;
}

export interface Inspection {
  orderId: string;
  chargeOk: boolean;
  runtimeMin: number | null;
  heatOk: boolean;
  exteriorOk: boolean;
  passed: boolean;
  note: string | null;
  createdAt: string;
}

export const SYMPTOMS = [
  "사용 시간이 짧아요",
  "충전이 안 돼요",
  "쓰다가 갑자기 꺼져요",
  "충전 표시등이 깜빡여요",
  "배터리가 부풀었어요",
] as const;

export const USAGE_AGES = ["1년 미만", "1~3년", "3~5년", "5년 이상"] as const;

/** 관리자 화면용 상태 이름 */
export const STATUS_LABEL: Record<OrderStatus, string> = {
  REQUESTED: "모델 확인 중",
  PAYMENT_PENDING: "입금 대기",
  PAID: "수거 예정",
  PICKED_UP: "수거 완료",
  AT_PARTNER: "업체 입고",
  REPAIRING: "교체 중",
  QC: "품질검사",
  NOT_REPAIRABLE: "교체 불가",
  DELIVERY_SCHEDULED: "배송 예정",
  DELIVERED: "배송 완료",
  AS_REQUESTED: "AS 요청",
  CANCELED: "취소",
};

/** 고객 화면용 상태 이름. 협력업체가 드러나지 않게 한다. */
export const CUSTOMER_STATUS_LABEL: Record<OrderStatus, string> = {
  ...STATUS_LABEL,
  AT_PARTNER: "배터리 진단",
  REPAIRING: "배터리 교체 중",
};

/** 고객 화면용 상태 이름 (주문 종류에 맞게) */
export function customerStatusLabel(status: OrderStatus, kind: OrderKind): string {
  if (kind !== "knife") return CUSTOMER_STATUS_LABEL[status];
  const knife: Partial<Record<OrderStatus, string>> = {
    REQUESTED: "칼 확인 중",
    AT_PARTNER: "칼 상태 확인",
    REPAIRING: "칼 연마 중",
    QC: "마무리 점검",
    NOT_REPAIRABLE: "연마 불가",
  };
  return knife[status] ?? CUSTOMER_STATUS_LABEL[status];
}

/** 고객 타임라인 단계. 각 단계에 도달했다고 보는 상태들 */
export const CUSTOMER_STEPS: { label: string; reachedBy: OrderStatus[] }[] = [
  { label: "신청 접수", reachedBy: [] },
  { label: "입금 확인", reachedBy: ["PAID"] },
  { label: "수거 완료", reachedBy: ["PICKED_UP"] },
  { label: "배터리 진단", reachedBy: ["AT_PARTNER", "NOT_REPAIRABLE"] },
  { label: "배터리 교체", reachedBy: ["REPAIRING"] },
  { label: "품질검사", reachedBy: ["QC"] },
  { label: "배송 예정", reachedBy: ["DELIVERY_SCHEDULED"] },
  { label: "배송 완료", reachedBy: ["DELIVERED"] },
];

/** 주문 종류에 맞는 고객 타임라인. 단계 수와 순서는 같고 이름만 다르다 */
export function customerSteps(kind: OrderKind): { label: string; reachedBy: OrderStatus[] }[] {
  if (kind !== "knife") return CUSTOMER_STEPS;
  const names: Record<number, string> = { 3: "칼 상태 확인", 4: "칼 연마", 5: "마무리 점검" };
  return CUSTOMER_STEPS.map((s, i) => (names[i] ? { ...s, label: names[i] } : s));
}

const FLOW: OrderStatus[] = [
  "REQUESTED",
  "PAYMENT_PENDING",
  "PAID",
  "PICKED_UP",
  "AT_PARTNER",
  "REPAIRING",
  "QC",
  "DELIVERY_SCHEDULED",
  "DELIVERED",
];

/** 고객 타임라인에서 현재 몇 번째 단계까지 왔는지 (0부터) */
export function customerStepIndex(status: OrderStatus): number {
  if (status === "AS_REQUESTED") return CUSTOMER_STEPS.length - 1;
  if (status === "NOT_REPAIRABLE") return 3;
  if (status === "CANCELED" || status === "REQUESTED" || status === "PAYMENT_PENDING") return 0;
  const i = CUSTOMER_STEPS.findIndex((s) => s.reachedBy.includes(status));
  return i < 0 ? 0 : i;
}

/** 관리자가 할 수 있는 상태 변경 */
export const ADMIN_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  REQUESTED: ["PAYMENT_PENDING", "CANCELED"],
  PAYMENT_PENDING: ["PAID", "CANCELED"],
  PAID: ["PICKED_UP", "CANCELED"],
  PICKED_UP: ["AT_PARTNER"],
  AT_PARTNER: ["REPAIRING", "NOT_REPAIRABLE"],
  REPAIRING: ["QC"],
  QC: ["DELIVERY_SCHEDULED", "REPAIRING"],
  NOT_REPAIRABLE: ["DELIVERY_SCHEDULED"],
  DELIVERY_SCHEDULED: ["DELIVERED"],
  DELIVERED: [],
  AS_REQUESTED: ["PICKED_UP"],
  CANCELED: [],
};

/** 고객이 직접 취소할 수 있는 상태 (수거 전) */
export const CUSTOMER_CANCELABLE: OrderStatus[] = ["REQUESTED", "PAYMENT_PENDING"];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ADMIN_TRANSITIONS[from].includes(to);
}

export function isActive(status: OrderStatus): boolean {
  return status !== "DELIVERED" && status !== "CANCELED";
}

export function flowIndex(status: OrderStatus): number {
  return FLOW.indexOf(status);
}

/** 최소 보증 기간. 모델에 따라 최대 12개월까지 안내한다 (src/lib/marketing.ts) */
export const WARRANTY_MONTHS = 6;

export function warrantyEnds(deliveredAt: string): Date {
  const d = new Date(deliveredAt);
  d.setMonth(d.getMonth() + WARRANTY_MONTHS);
  return d;
}

/** 보증이 있는 주문인지. 칼 연마는 소모성 작업이라 보증하지 않는다 */
export function hasWarranty(kind: OrderKind): boolean {
  return kind !== "knife";
}

export function inWarranty(order: Pick<Order, "status" | "deliveredAt" | "category">, now = new Date()): boolean {
  return hasWarranty(order.category) && order.status === "DELIVERED" && !!order.deliveredAt && warrantyEnds(order.deliveredAt) > now;
}

export function formatWon(n: number): string {
  return n.toLocaleString("ko-KR") + "원";
}

// ---------- 문의 ----------

/** general: 로그인한 고객의 일반 문의 / pin_reset: 로그인 없이 보내는 비밀번호 재설정 요청 */
export type InquiryKind = "general" | "pin_reset";

export interface Inquiry {
  id: string;
  kind: InquiryKind;
  /** 로그인한 고객이면 계정, 비밀번호 재설정 요청이면 동·호수로 찾은 계정 (없으면 null) */
  customerId: string | null;
  orderId: string | null;
  dong: string;
  ho: string;
  /** 요청한 사람이 적은 연락처 */
  phone: string;
  body: string;
  answer: string | null;
  status: "open" | "answered";
  createdAt: string;
  answeredAt: string | null;
}

// ---------- 알림 발송 기록 ----------

export type NotifyEvent =
  | "ORDER_RECEIVED"
  | "QUOTE_READY"
  | "PAID"
  | "PICKED_UP"
  | "DELIVERY_SCHEDULED"
  | "RETURN_SCHEDULED"
  | "DELIVERED"
  | "CANCELED"
  | "INQUIRY_ANSWERED"
  | "PIN_RESET"
  | "ADMIN_NEW_ORDER"
  | "ADMIN_NEW_INQUIRY"
  | "ADMIN_PAYMENT_REPORTED";

export type NotifyChannel = "alimtalk" | "push" | "sms_manual" | "kakao_manual";

export interface NotificationLog {
  id: string;
  event: NotifyEvent;
  /** alimtalk: 솔라피 알림톡·문자 / push: 웹 푸시 / sms_manual: 운영자가 자기 휴대폰으로 보낸 문자 */
  channel: NotifyChannel;
  orderId: string | null;
  inquiryId: string | null;
  /** 받는 번호 (뒤 4자리만 남겨서 저장) */
  toMasked: string;
  /** sent: 발송 성공 / failed: 실패 / skipped: 설정 전이라 보내지 않음 / manual: 운영자가 문자 앱을 열었음 (실제 전송은 확인 불가) */
  status: "sent" | "failed" | "skipped" | "manual";
  detail: string | null;
  createdAt: string;
}

// ---------- 웹 푸시 ----------

export interface PushSubscriptionRecord {
  id: string;
  /** 고객 기기면 고객 ID, 운영자 기기면 null */
  customerId: string | null;
  admin: boolean;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string | null;
  createdAt: string;
}

/** 고객이 '입금 완료'를 눌렀을 때 주문 기록에 남기는 문장 */
export const PAYMENT_REPORT_NOTE = "고객이 입금 완료를 눌렀어요";
