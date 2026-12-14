import type {
  Inquiry,
  NotificationLog,
  PushSubscriptionRecord,
  Customer,
  Inspection,
  Model,
  Order,
  OrderEvent,
  OrderStatus,
  Partner,
} from "@/lib/domain";
import type { MarketPost, MarketPostPatch, NewMarketPost } from "@/lib/market";
import type { NewQuoteRequest, QuotePatch, QuoteRequest, QuoteStatus } from "@/lib/quote";
import type { TrafficEvent } from "@/lib/traffic";
import type { PageView } from "@/lib/pageviews";
import type { Coupon, CouponKind, NewCoupon } from "@/lib/coupon";

export type NewOrder = Omit<
  Order,
  "id" | "orderNo" | "accessToken" | "createdAt" | "updatedAt" | "paidAt" | "pickupDate" | "deliveryDate" | "deliveredAt" | "refunded" | "depositorName" | "partnerId" | "discount" | "couponId"
> & { partnerId?: string | null; /** 고객이 고른 수거일 */ pickupDate?: string | null };

export type OrderPatch = Partial<
  Pick<
    Order,
    | "status"
    | "price"
    | "partnerCost"
    | "partnerId"
    | "paidAt"
    | "pickupDate"
    | "deliveryDate"
    | "deliveredAt"
    | "refunded"
    | "depositorName"
    | "memo"
    | "modelName"
    | "discount"
    | "couponId"
  >
>;

export type CustomerPatch = Partial<Pick<Customer, "name" | "phone" | "doorCodeEnc" | "pinHash" | "failedCount" | "lockedUntil" | "kakaoLinkedAt">>;

export type NewCustomer = Pick<Customer, "dong" | "ho" | "pinHash"> & Partial<Pick<Customer, "name" | "phone">>;

/** 한 세대에 가입할 수 있는 최대 인원 */
export const MAX_ACCOUNTS_PER_UNIT = 3;

/** 같은 동·호수에 같은 휴대폰 번호로 이미 가입했을 때 */
export class UnitTakenError extends Error {
  readonly code = "UNIT_TAKEN";
}

/** 한 세대에 이미 최대 인원이 가입했을 때 */
export class UnitFullError extends Error {
  readonly code = "UNIT_FULL";
}

export function isUnitFull(e: unknown): boolean {
  return e instanceof UnitFullError || (typeof e === "object" && e !== null && (e as { code?: unknown }).code === "UNIT_FULL");
}

/** 빌드하면 저장소와 화면 코드가 다른 묶음에 들어가 instanceof가 틀릴 수 있어서 표시값으로 확인한다 */
export function isUnitTaken(e: unknown): boolean {
  return e instanceof UnitTakenError || (typeof e === "object" && e !== null && (e as { code?: unknown }).code === "UNIT_TAKEN");
}

export type ModelPatch = Partial<Pick<Model, "partnerCost" | "price" | "options" | "partnerId" | "active" | "protectCircuitFee">>;

/**
 * 앱이 쓰는 저장소. 데모 모드는 메모리, 운영은 Supabase 구현을 쓴다.
 * 모든 접근은 서버에서만 일어나고, 권한 확인은 호출하는 쪽(서버 액션·페이지)이 한다.
 */
export interface Store {
  getCustomer(id: string): Promise<Customer | null>;
  /** 한 세대(동·호수)에 가입한 계정들. 최대 3개 */
  listCustomersByUnit(dong: string, ho: string): Promise<Customer[]>;
  /** 같은 동·호수·번호가 있으면 UnitTakenError, 세대 인원이 다 찼으면 UnitFullError */
  createCustomer(input: NewCustomer): Promise<Customer>;
  updateCustomer(id: string, patch: CustomerPatch): Promise<Customer>;
  /** 계정 삭제 (비밀번호를 잊은 고객이 다시 가입할 수 있게). 주문 기록은 남기고 로그인만 막는다 */
  releaseCustomer(id: string): Promise<void>;
  listCustomers(ids: string[]): Promise<Customer[]>;
  /** 관리자 회원 관리: 삭제하지 않은 모든 회원 */
  listAllCustomers(): Promise<Customer[]>;

  listModels(opts?: { activeOnly?: boolean }): Promise<Model[]>;
  getModel(id: string): Promise<Model | null>;
  updateModel(id: string, patch: ModelPatch): Promise<Model>;

  listPartners(): Promise<Partner[]>;

  createOrder(input: NewOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | null>;
  getOrderByToken(token: string): Promise<Order | null>;
  listOrdersByCustomer(customerId: string): Promise<Order[]>;
  listOrders(opts?: { statuses?: OrderStatus[] }): Promise<Order[]>;
  updateOrder(id: string, patch: OrderPatch): Promise<Order>;

  addEvent(ev: Omit<OrderEvent, "id" | "createdAt">): Promise<OrderEvent>;
  listEvents(orderId: string): Promise<OrderEvent[]>;
  /** 주어진 주문들 가운데 이 메모가 남은 주문 id (예: 고객이 입금 완료를 누른 주문) */
  orderIdsWithNote(orderIds: string[], note: string): Promise<string[]>;

  saveInspection(ins: Omit<Inspection, "createdAt">): Promise<Inspection>;
  getInspection(orderId: string): Promise<Inspection | null>;

  listClosedDates(): Promise<string[]>;

  /** 로그인 실패 기록 (접속지별 시도 제한) */
  recordLoginFailure(ip: string): Promise<void>;
  countLoginFailures(ip: string, sinceIso: string): Promise<number>;

  createInquiry(input: Omit<Inquiry, "id" | "answer" | "status" | "createdAt" | "answeredAt">): Promise<Inquiry>;
  getInquiry(id: string): Promise<Inquiry | null>;
  listInquiries(opts?: { customerId?: string; status?: Inquiry["status"] }): Promise<Inquiry[]>;
  answerInquiry(id: string, answer: string): Promise<Inquiry>;

  addNotification(log: Omit<NotificationLog, "id" | "createdAt">): Promise<void>;
  listNotifications(opts: { orderId?: string; inquiryId?: string }): Promise<NotificationLog[]>;

  /** 같은 endpoint가 있으면 주인을 바꿔 저장한다 */
  savePushSubscription(sub: Omit<PushSubscriptionRecord, "id" | "createdAt">): Promise<void>;
  listPushSubscriptions(who: { customerId: string } | { admin: true }): Promise<PushSubscriptionRecord[]>;
  deletePushSubscription(endpoint: string): Promise<void>;

  /** 단지 당근 게시글 링크. 최근 올린 순 */
  listMarketPosts(opts?: { visibleOnly?: boolean }): Promise<MarketPost[]>;
  createMarketPost(input: NewMarketPost): Promise<MarketPost>;
  updateMarketPost(id: string, patch: MarketPostPatch): Promise<MarketPost>;
  deleteMarketPost(id: string): Promise<void>;

  /** 견적 문의. 최근 순 */
  createQuote(input: NewQuoteRequest): Promise<QuoteRequest>;
  getQuote(id: string): Promise<QuoteRequest | null>;
  listQuotes(opts?: { customerId?: string; statuses?: QuoteStatus[] }): Promise<QuoteRequest[]>;
  updateQuote(id: string, patch: QuotePatch): Promise<QuoteRequest>;

  /** 유입 경로 (?from=출처) 기록 */
  addTrafficEvent(e: Omit<TrafficEvent, "createdAt">): Promise<void>;
  listTrafficEvents(sinceIso: string): Promise<TrafficEvent[]>;

  /** 방문 기록 (화면 열람) */
  addPageView(v: Omit<PageView, "createdAt">): Promise<void>;
  listPageViews(sinceIso: string): Promise<PageView[]>;

  /** 할인 쿠폰. 조건을 하나 이상 줘야 한다. 오래된 순 */
  createCoupon(input: NewCoupon): Promise<Coupon>;
  listCoupons(opts: { customerId?: string; unit?: { dong: string; ho: string }; kind?: CouponKind; refId?: string }): Promise<Coupon[]>;
  /** 아직 안 쓴 쿠폰을 이 주문에 쓴다. 그새 다른 주문에 쓰였으면 false */
  claimCoupon(id: string, orderId: string): Promise<boolean>;
  /** 주문이 취소되면 쿠폰을 되돌려 준다 */
  releaseCoupon(id: string): Promise<void>;
  /** 친구 초대 코드 */
  getRefCode(customerId: string): Promise<string | null>;
  /** 같은 코드가 이미 있으면 false */
  createRefCode(customerId: string, code: string): Promise<boolean>;
  findRefOwner(code: string): Promise<string | null>;
}
