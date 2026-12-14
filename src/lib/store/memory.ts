import { randomUUID } from "node:crypto";
import type { Customer, Inquiry, Inspection, Model, NotificationLog, Order, OrderEvent, Partner, PushSubscriptionRecord } from "@/lib/domain";
import { newAccessToken } from "@/lib/token";
import type { MarketPost } from "@/lib/market";
import type { QuoteRequest } from "@/lib/quote";
import type { TrafficEvent } from "@/lib/traffic";
import type { PageView } from "@/lib/pageviews";
import type { Coupon } from "@/lib/coupon";
import seedModels from "@/data/models.json";
import { seoulToday } from "@/lib/schedule";
import { phoneDigits as digits } from "@/lib/phone";
import { MAX_ACCOUNTS_PER_UNIT, UnitFullError, UnitTakenError, type Store } from "./types";

// 데모 모드 저장소. 서버 프로세스 메모리에 있어서 재시작하면 초기화된다.

export const DEMO_PARTNER_ID = "partner-taegeuk";

interface Db {
  customers: Map<string, Customer>;
  models: Map<string, Model>;
  partners: Partner[];
  orders: Map<string, Order>;
  events: OrderEvent[];
  /** 삭제된 계정 id */
  released: Set<string>;
  inspections: Map<string, Inspection>;
  orderSeq: Map<string, number>;
  loginFailures: { ip: string; at: string }[];
  inquiries: Map<string, Inquiry>;
  notifications: NotificationLog[];
  pushSubs: Map<string, PushSubscriptionRecord>;
  market: Map<string, MarketPost>;
  quotes: Map<string, QuoteRequest>;
  traffic: TrafficEvent[];
  pageViews: PageView[];
  coupons: Coupon[];
  refCodes: Map<string, string>;
}

type SeedModel = Omit<Model, "partnerId" | "active"> & { active?: boolean };

export function createMemoryDb(): Db {
  const models = new Map<string, Model>();
  for (const m of seedModels as SeedModel[]) {
    models.set(m.id, { ...m, variants: m.variants ?? [], partnerId: DEMO_PARTNER_ID, active: m.active ?? true });
  }
  return {
    customers: new Map(),
    models,
    partners: [
      { id: DEMO_PARTNER_ID, name: "태극전기 (asbattery.com)", region: "미정", contact: null },
      { id: "partner-yongsan", name: "용산 협력업체", region: "용산", contact: null },
      { id: "partner-guro", name: "구로 협력업체", region: "구로", contact: null },
      { id: "partner-jangji", name: "장지 협력업체", region: "장지", contact: null },
      { id: "partner-knife", name: "칼 연마 협력업체", region: "미정", contact: null },
    ],
    orders: new Map(),
    events: [],
    released: new Set(),
    inspections: new Map(),
    orderSeq: new Map(),
    loginFailures: [],
    inquiries: new Map(),
    notifications: [],
    pushSubs: new Map(),
    market: new Map(
      [
        { url: "https://www.daangn.com/articles/1307633587", title: "당근 게시글 1 (데모)", price: 15000, place: "잠실동", status: "selling" as const, ago: 17 },
        { url: "https://www.daangn.com/articles/1300683031", title: "당근 게시글 2 (데모)", price: 3000, place: "잠실동", status: "reserved" as const, ago: 300 },
      ].map(({ ago, ...p }, i): [string, MarketPost] => {
        const id = `demo-market-${i + 1}`;
        return [id, { ...p, id, imageUrl: null, hidden: false, customerId: null, createdAt: new Date(Date.now() - ago * 60_000).toISOString(), postedAt: new Date(Date.now() - ago * 2 * 60_000).toISOString(), checkedAt: null, gone: false }];
      }),
    ),
    quotes: new Map(),
    traffic: [],
    pageViews: [],
    coupons: [],
    refCodes: new Map(),
  };
}

const clone = <T,>(v: T): T => structuredClone(v);
const now = () => new Date().toISOString();

export function createMemoryStore(db: Db = createMemoryDb()): Store {
  const live = () => [...db.customers.values()].filter((x) => !db.released.has(x.id));
  return {
    async getCustomer(id) {
      const c = db.customers.get(id);
      return c && !db.released.has(id) ? clone(c) : null;
    },
    async listAllCustomers() {
      return live().map(clone);
    },
    async listCustomersByUnit(dong, ho) {
      return live()
        .filter((x) => x.dong === dong && x.ho === ho)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map(clone);
    },
    async createCustomer(input) {
      const unit = live().filter((x) => x.dong === input.dong && x.ho === input.ho);
      if (input.phone && unit.some((x) => x.phone && digits(x.phone) === digits(input.phone!))) throw new UnitTakenError();
      if (unit.length >= MAX_ACCOUNTS_PER_UNIT) throw new UnitFullError();
      const c: Customer = {
        id: randomUUID(),
        name: input.name ?? null,
        phone: input.phone ?? null,
        dong: input.dong,
        ho: input.ho,
        pinHash: input.pinHash,
        failedCount: 0,
        lockedUntil: null,
        doorCodeEnc: null,
        kakaoLinkedAt: null,
        createdAt: now(),
      };
      db.customers.set(c.id, c);
      return clone(c);
    },
    async updateCustomer(id, patch) {
      const c = db.customers.get(id);
      if (!c) throw new Error("고객 정보를 찾을 수 없어요.");
      if (patch.phone && live().some((x) => x.id !== id && x.dong === c.dong && x.ho === c.ho && x.phone && digits(x.phone) === digits(patch.phone!)))
        throw new UnitTakenError();
      Object.assign(c, patch);
      return clone(c);
    },
    async releaseCustomer(id) {
      const c = db.customers.get(id);
      if (!c) throw new Error("고객 정보를 찾을 수 없어요.");
      c.doorCodeEnc = null;
      db.released.add(id);
    },
    async listCustomers(ids) {
      return ids.map((id) => db.customers.get(id)).filter((c): c is Customer => !!c).map(clone);
    },

    async listModels(opts) {
      const all = [...db.models.values()];
      return clone(opts?.activeOnly ? all.filter((m) => m.active) : all);
    },
    async getModel(id) {
      const m = db.models.get(id);
      return m ? clone(m) : null;
    },
    async updateModel(id, patch) {
      const m = db.models.get(id);
      if (!m) throw new Error("모델을 찾을 수 없어요.");
      Object.assign(m, patch);
      return clone(m);
    },

    async listPartners() {
      return clone(db.partners);
    },

    async createOrder(input) {
      const day = seoulToday().slice(2).replace(/-/g, "");
      const seq = (db.orderSeq.get(day) ?? 0) + 1;
      db.orderSeq.set(day, seq);
      const o: Order = {
        ...input,
        partnerId: input.partnerId ?? null,
        id: randomUUID(),
        orderNo: `PR-${day}-${String(seq).padStart(2, "0")}`,
        accessToken: newAccessToken(),
        depositorName: null,
        paidAt: null,
        pickupDate: input.pickupDate ?? null,
        deliveryDate: null,
        deliveredAt: null,
        refunded: false,
        discount: 0,
        couponId: null,
        createdAt: now(),
        updatedAt: now(),
      };
      db.orders.set(o.id, o);
      return clone(o);
    },
    async getOrder(id) {
      const o = db.orders.get(id);
      return o ? clone(o) : null;
    },
    async getOrderByToken(token) {
      const o = [...db.orders.values()].find((x) => x.accessToken === token);
      return o ? clone(o) : null;
    },
    async listOrdersByCustomer(customerId) {
      return clone(
        [...db.orders.values()].filter((o) => o.customerId === customerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async listOrders(opts) {
      const all = [...db.orders.values()].filter((o) => !opts?.statuses || opts.statuses.includes(o.status));
      return clone(all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async updateOrder(id, patch) {
      const o = db.orders.get(id);
      if (!o) throw new Error("주문을 찾을 수 없어요.");
      Object.assign(o, patch, { updatedAt: now() });
      return clone(o);
    },

    async addEvent(ev) {
      const e: OrderEvent = { ...ev, id: randomUUID(), createdAt: now() };
      db.events.push(e);
      return clone(e);
    },
    async listEvents(orderId) {
      return clone(db.events.filter((e) => e.orderId === orderId));
    },
    async orderIdsWithNote(orderIds, note) {
      const want = new Set(orderIds);
      return [...new Set(db.events.filter((e) => want.has(e.orderId) && e.note === note).map((e) => e.orderId))];
    },

    async saveInspection(ins) {
      const i: Inspection = { ...ins, createdAt: now() };
      db.inspections.set(ins.orderId, i);
      return clone(i);
    },
    async getInspection(orderId) {
      const i = db.inspections.get(orderId);
      return i ? clone(i) : null;
    },

    async listClosedDates() {
      return [];
    },

    async recordLoginFailure(ip) {
      db.loginFailures.push({ ip, at: now() });
      if (db.loginFailures.length > 5000) db.loginFailures.splice(0, 1000);
    },
    async countLoginFailures(ip, sinceIso) {
      return db.loginFailures.filter((f) => f.ip === ip && f.at >= sinceIso).length;
    },

    async createInquiry(input) {
      const q: Inquiry = { ...input, id: randomUUID(), answer: null, status: "open", createdAt: now(), answeredAt: null };
      db.inquiries.set(q.id, q);
      return clone(q);
    },
    async getInquiry(id) {
      const q = db.inquiries.get(id);
      return q ? clone(q) : null;
    },
    async listInquiries(opts) {
      return clone(
        [...db.inquiries.values()]
          .filter((q) => (!opts?.customerId || q.customerId === opts.customerId) && (!opts?.status || q.status === opts.status))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async answerInquiry(id, answer) {
      const q = db.inquiries.get(id);
      if (!q) throw new Error("문의를 찾을 수 없어요.");
      Object.assign(q, { answer, status: "answered", answeredAt: now() });
      return clone(q);
    },

    async addNotification(log) {
      db.notifications.push({ ...log, id: randomUUID(), createdAt: now() });
    },
    async listNotifications(opts) {
      return clone(
        db.notifications.filter((n) => (!opts.orderId || n.orderId === opts.orderId) && (!opts.inquiryId || n.inquiryId === opts.inquiryId)),
      );
    },

    async savePushSubscription(sub) {
      const prev = db.pushSubs.get(sub.endpoint);
      db.pushSubs.set(sub.endpoint, { ...sub, id: prev?.id ?? randomUUID(), createdAt: prev?.createdAt ?? now() });
    },
    async listPushSubscriptions(who) {
      return clone([...db.pushSubs.values()].filter((s) => ("admin" in who ? s.admin : s.customerId === who.customerId)));
    },
    async deletePushSubscription(endpoint) {
      db.pushSubs.delete(endpoint);
    },

    async listMarketPosts(opts) {
      return clone(
        [...db.market.values()].filter((p) => !opts?.visibleOnly || !p.hidden).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async createMarketPost(input) {
      const p: MarketPost = {
        title: "",
        price: null,
        place: null,
        imageUrl: null,
        status: "selling",
        hidden: false,
        customerId: null,
        postedAt: null,
        ...input,
        checkedAt: null,
        gone: false,
        id: randomUUID(),
        createdAt: now(),
      };
      db.market.set(p.id, p);
      return clone(p);
    },
    async updateMarketPost(id, patch) {
      const p = db.market.get(id);
      if (!p) throw new Error("게시글을 찾을 수 없어요.");
      Object.assign(p, patch);
      return clone(p);
    },
    async deleteMarketPost(id) {
      db.market.delete(id);
    },

    async createQuote(input) {
      const t = now();
      const q: QuoteRequest = { ...input, id: randomUUID(), status: "open", replies: [], createdAt: t, updatedAt: t };
      db.quotes.set(q.id, q);
      return clone(q);
    },
    async getQuote(id) {
      const q = db.quotes.get(id);
      return q ? clone(q) : null;
    },
    async listQuotes(opts) {
      return clone(
        [...db.quotes.values()]
          .filter((q) => (!opts?.customerId || q.customerId === opts.customerId) && (!opts?.statuses || opts.statuses.includes(q.status)))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async addTrafficEvent(e) {
      db.traffic.push({ ...e, createdAt: now() });
    },
    async listTrafficEvents(sinceIso) {
      return clone(db.traffic.filter((e) => e.createdAt >= sinceIso));
    },
    async addPageView(v) {
      db.pageViews.push({ ...v, createdAt: now() });
    },
    async listPageViews(sinceIso) {
      return clone(db.pageViews.filter((v) => v.createdAt >= sinceIso).reverse());
    },

    async createCoupon(input) {
      const c: Coupon = { ...input, id: randomUUID(), orderId: null, usedAt: null, createdAt: now() };
      db.coupons.push(c);
      return clone(c);
    },
    async listCoupons(opts) {
      return clone(
        db.coupons.filter(
          (c) =>
            (!opts.customerId || c.customerId === opts.customerId) &&
            (!opts.unit || (c.dong === opts.unit.dong && c.ho === opts.unit.ho)) &&
            (!opts.kind || c.kind === opts.kind) &&
            (!opts.refId || c.refId === opts.refId),
        ),
      );
    },
    async claimCoupon(id, orderId) {
      const c = db.coupons.find((x) => x.id === id);
      if (!c || c.orderId) return false;
      c.orderId = orderId;
      c.usedAt = now();
      return true;
    },
    async releaseCoupon(id) {
      const c = db.coupons.find((x) => x.id === id);
      if (c) Object.assign(c, { orderId: null, usedAt: null });
    },
    async getRefCode(customerId) {
      for (const [code, owner] of db.refCodes) if (owner === customerId) return code;
      return null;
    },
    async createRefCode(customerId, code) {
      if (db.refCodes.has(code)) return false;
      db.refCodes.set(code, customerId);
      return true;
    },
    async findRefOwner(code) {
      return db.refCodes.get(code) ?? null;
    },
    async updateQuote(id, patch) {
      const q = db.quotes.get(id);
      if (!q) throw new Error("견적 문의를 찾을 수 없어요.");
      Object.assign(q, patch, { updatedAt: now() });
      return clone(q);
    },
  };
}
