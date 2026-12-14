import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Customer, Inquiry, Inspection, Model, NotificationLog, Order, OrderEvent, Partner, PushSubscriptionRecord } from "@/lib/domain";
import { newAccessToken } from "@/lib/token";
import type { MarketPost } from "@/lib/market";
import type { QuoteRequest } from "@/lib/quote";
import type { TrafficEvent } from "@/lib/traffic";
import type { PageView } from "@/lib/pageviews";
import type { Coupon } from "@/lib/coupon";
import { UnitFullError, UnitTakenError, type Store } from "./types";

// 운영 저장소. 서비스 롤 키로 서버에서만 접근한다 (테이블은 RLS로 외부 접근 차단).

type Row = Record<string, unknown>;

const toCustomer = (r: Row): Customer => ({
  id: r.id as string,
  name: (r.name as string) ?? null,
  phone: (r.phone as string) ?? null,
  dong: r.dong as string,
  ho: r.ho as string,
  pinHash: r.pin_hash as string,
  failedCount: (r.failed_count as number) ?? 0,
  lockedUntil: (r.locked_until as string) ?? null,
  doorCodeEnc: (r.door_code_enc as string) ?? null,
  kakaoLinkedAt: (r.kakao_linked_at as string) ?? null,
  createdAt: r.created_at as string,
});

const toMarketPost = (r: Row): MarketPost => ({
  id: r.id as string,
  url: r.url as string,
  title: (r.title as string) ?? "",
  price: (r.price as number) ?? null,
  place: (r.place as string) ?? null,
  imageUrl: (r.image_url as string) ?? null,
  status: r.status as MarketPost["status"],
  hidden: !!r.hidden,
  customerId: (r.customer_id as string) ?? null,
  createdAt: r.created_at as string,
  postedAt: (r.posted_at as string) ?? null,
  checkedAt: (r.checked_at as string) ?? null,
  gone: !!r.gone,
});

const toQuote = (r: Row): QuoteRequest => ({
  id: r.id as string,
  customerId: (r.customer_id as string) ?? null,
  dong: r.dong as string,
  ho: r.ho as string,
  phone: (r.phone as string) ?? null,
  category: r.category as string,
  body: (r.body as string) ?? "",
  wish: (r.wish as string) ?? null,
  shareContact: !!r.share_contact,
  status: r.status as QuoteRequest["status"],
  replies: Array.isArray(r.replies) ? (r.replies as QuoteRequest["replies"]) : [],
  createdAt: r.created_at as string,
  updatedAt: (r.updated_at as string) ?? (r.created_at as string),
});

/** 0013(당근 날짜·상태 확인) SQL 을 아직 안 돌렸으면 새 칸을 빼고 다시 저장한다 */
const MARKET_0013 = ["posted_at", "checked_at", "gone"];
async function withoutNew0013(row: Row, run: (row: Row) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const res = await run(row);
  if (res.error && MARKET_0013.some((c) => res.error!.message.includes(c))) {
    const rest = Object.fromEntries(Object.entries(row).filter(([k]) => !MARKET_0013.includes(k)));
    if (Object.keys(rest).length) return must(await run(rest));
  }
  return must(res);
}

const toCoupon = (r: Row): Coupon => ({
  id: r.id as string,
  customerId: r.customer_id as string,
  dong: r.dong as string,
  ho: r.ho as string,
  kind: r.kind as Coupon["kind"],
  amount: r.amount as number,
  refId: (r.ref_id as string) ?? null,
  orderId: (r.order_id as string) ?? null,
  usedAt: (r.used_at as string) ?? null,
  expiresAt: r.expires_at as string,
  createdAt: r.created_at as string,
});

const toModel = (r: Row): Model => ({
  id: r.id as string,
  category: r.category as Model["category"],
  brand: r.brand as string,
  name: r.name as string,
  variants: (r.variants as string[]) ?? [],
  partnerId: (r.partner_id as string) ?? null,
  partnerCost: r.partner_cost as number,
  price: r.price as number,
  options: (r.options as Model["options"]) ?? [],
  protectCircuitFee: (r.protect_circuit_fee as number) ?? null,
  active: !!r.active,
  sourceUrl: (r.source_url as string) ?? null,
});

const toOrder = (r: Row): Order => ({
  id: r.id as string,
  orderNo: r.order_no as string,
  accessToken: r.access_token as string,
  customerId: r.customer_id as string,
  category: r.category as Order["category"],
  brand: r.brand as string,
  modelId: (r.model_id as string) ?? null,
  modelName: r.model_name as string,
  optionLabel: (r.option_label as string) ?? null,
  items: (r.items as Order["items"]) ?? [],
  deliveryFee: (r.delivery_fee as number) ?? 0,
  symptoms: (r.symptoms as string[]) ?? [],
  usageAge: (r.usage_age as string) ?? null,
  memo: (r.memo as string) ?? null,
  price: (r.price as number) ?? null,
  discount: (r.discount as number) ?? 0,
  couponId: (r.coupon_id as string) ?? null,
  partnerCost: (r.partner_cost as number) ?? null,
  partnerId: (r.partner_id as string) ?? null,
  status: r.status as Order["status"],
  dong: r.dong as string,
  ho: r.ho as string,
  phone: r.phone as string,
  packagingAgreedAt: r.packaging_agreed_at as string,
  depositorName: (r.depositor_name as string) ?? null,
  paidAt: (r.paid_at as string) ?? null,
  pickupDate: (r.pickup_date as string) ?? null,
  deliveryDate: (r.delivery_date as string) ?? null,
  deliveredAt: (r.delivered_at as string) ?? null,
  refunded: !!r.refunded,
  createdAt: r.created_at as string,
  updatedAt: r.updated_at as string,
});

const toEvent = (r: Row): OrderEvent => ({
  id: r.id as string,
  orderId: r.order_id as string,
  from: (r.from_status as OrderEvent["from"]) ?? null,
  to: r.to_status as OrderEvent["to"],
  actor: r.actor as OrderEvent["actor"],
  note: (r.note as string) ?? null,
  createdAt: r.created_at as string,
});

const toInspection = (r: Row): Inspection => ({
  orderId: r.order_id as string,
  chargeOk: !!r.charge_ok,
  runtimeMin: (r.runtime_min as number) ?? null,
  heatOk: !!r.heat_ok,
  exteriorOk: !!r.exterior_ok,
  passed: !!r.passed,
  note: (r.note as string) ?? null,
  createdAt: r.created_at as string,
});

const snake: Record<string, string> = {
  imageUrl: "image_url",
  postedAt: "posted_at",
  checkedAt: "checked_at",
  shareContact: "share_contact",
  updatedAt: "updated_at",
  doorCodeEnc: "door_code_enc",
  pinHash: "pin_hash",
  failedCount: "failed_count",
  lockedUntil: "locked_until",
  partnerCost: "partner_cost",
  partnerId: "partner_id",
  protectCircuitFee: "protect_circuit_fee",
  sourceUrl: "source_url",
  customerId: "customer_id",
  modelId: "model_id",
  modelName: "model_name",
  optionLabel: "option_label",
  deliveryFee: "delivery_fee",
  usageAge: "usage_age",
  packagingAgreedAt: "packaging_agreed_at",
  depositorName: "depositor_name",
  paidAt: "paid_at",
  pickupDate: "pickup_date",
  deliveryDate: "delivery_date",
  deliveredAt: "delivered_at",
  orderId: "order_id",
  chargeOk: "charge_ok",
  runtimeMin: "runtime_min",
  heatOk: "heat_ok",
  exteriorOk: "exterior_ok",
  inquiryId: "inquiry_id",
  toMasked: "to_masked",
  answeredAt: "answered_at",
  accessToken: "access_token",
  kakaoLinkedAt: "kakao_linked_at",
  userAgent: "user_agent",
  couponId: "coupon_id",
  refId: "ref_id",
  usedAt: "used_at",
  expiresAt: "expires_at",
};

const toInquiry = (r: Row): Inquiry => ({
  id: r.id as string,
  kind: r.kind as Inquiry["kind"],
  customerId: (r.customer_id as string) ?? null,
  orderId: (r.order_id as string) ?? null,
  dong: r.dong as string,
  ho: r.ho as string,
  phone: r.phone as string,
  body: r.body as string,
  answer: (r.answer as string) ?? null,
  status: r.status as Inquiry["status"],
  createdAt: r.created_at as string,
  answeredAt: (r.answered_at as string) ?? null,
});

const toNotification = (r: Row): NotificationLog => ({
  id: String(r.id),
  event: r.event as NotificationLog["event"],
  channel: ((r.channel as string) ?? "alimtalk") as NotificationLog["channel"],
  orderId: (r.order_id as string) ?? null,
  inquiryId: (r.inquiry_id as string) ?? null,
  toMasked: r.to_masked as string,
  status: r.status as NotificationLog["status"],
  detail: (r.detail as string) ?? null,
  createdAt: r.created_at as string,
});

export function toRow(obj: object): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[snake[k] ?? k] = v;
  return out;
}

// supabase-js는 스키마 타입 없이 쓰면 응답 타입이 들쭉날쭉해서 여기서 한 번에 정리한다
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function must(res: { data: unknown; error: { message: string } | null }): any {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function createSupabaseStore(client?: SupabaseClient): Store {
  const db =
    client ??
    createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

  return {
    async getCustomer(id) {
      const r = must(await db.from("customers").select("*").eq("id", id).maybeSingle());
      return r && !r.deleted_at ? toCustomer(r) : null;
    },
    async listAllCustomers() {
      return (must(await db.from("customers").select("*").order("created_at", { ascending: false }).limit(10000)) as Row[])
        .filter((r) => !r.deleted_at)
        .map(toCustomer);
    },
    async listCustomersByUnit(dong, ho) {
      // 삭제된 계정은 뺀다 (deleted_at 열은 0010 변경 후에 생긴다)
      return (must(await db.from("customers").select("*").eq("dong", dong).eq("ho", ho).order("created_at")) as Row[])
        .filter((r) => !r.deleted_at)
        .map(toCustomer);
    },
    async createCustomer(input) {
      const res = await db.from("customers").insert(toRow(input)).select().single();
      if (res.error?.code === "23505") throw new UnitTakenError();
      if (res.error?.message?.includes("UNIT_FULL")) throw new UnitFullError();
      return toCustomer(must(res));
    },
    async updateCustomer(id, patch) {
      const res = await db.from("customers").update(toRow(patch)).eq("id", id).select().single();
      if (res.error?.code === "23505") throw new UnitTakenError();
      return toCustomer(must(res));
    },
    async releaseCustomer(id) {
      const res = await db.from("customers").update({ deleted_at: new Date().toISOString(), door_code_enc: null }).eq("id", id);
      if (res.error) {
        if (/deleted_at/.test(res.error.message)) throw new Error("DB 변경(0010_customer_release.sql)을 먼저 실행해 주세요.");
        throw new Error(res.error.message);
      }
    },
    async listCustomers(ids) {
      if (!ids.length) return [];
      return must(await db.from("customers").select("*").in("id", ids)).map(toCustomer);
    },

    async listModels(opts) {
      let q = db.from("models").select("*").order("brand").order("name");
      if (opts?.activeOnly) q = q.eq("active", true);
      return must(await q).map(toModel);
    },
    async getModel(id) {
      const r = must(await db.from("models").select("*").eq("id", id).maybeSingle());
      return r ? toModel(r) : null;
    },
    async updateModel(id, patch) {
      return toModel(must(await db.from("models").update(toRow(patch)).eq("id", id).select().single()));
    },

    async listPartners() {
      return must(await db.from("partners").select("*").order("name")).map(
        (r: Row): Partner => ({ id: r.id as string, name: r.name as string, region: r.region as string, contact: (r.contact as string) ?? null }),
      );
    },

    async createOrder(input) {
      // order_no는 DB 트리거가 매긴다
      return toOrder(must(await db.from("orders").insert(toRow({ ...input, accessToken: newAccessToken() })).select().single()));
    },
    async getOrder(id) {
      const r = must(await db.from("orders").select("*").eq("id", id).maybeSingle());
      return r ? toOrder(r) : null;
    },
    async getOrderByToken(token) {
      const r = must(await db.from("orders").select("*").eq("access_token", token).maybeSingle());
      return r ? toOrder(r) : null;
    },
    async listOrdersByCustomer(customerId) {
      return must(await db.from("orders").select("*").eq("customer_id", customerId).order("created_at", { ascending: false })).map(toOrder);
    },
    async listOrders(opts) {
      let q = db.from("orders").select("*").order("created_at", { ascending: false }).limit(500);
      if (opts?.statuses) q = q.in("status", opts.statuses);
      return must(await q).map(toOrder);
    },
    async updateOrder(id, patch) {
      return toOrder(must(await db.from("orders").update(toRow(patch)).eq("id", id).select().single()));
    },

    async addEvent(ev) {
      const r = must(
        await db
          .from("order_events")
          .insert({ order_id: ev.orderId, from_status: ev.from, to_status: ev.to, actor: ev.actor, note: ev.note })
          .select()
          .single(),
      );
      return toEvent(r);
    },
    async listEvents(orderId) {
      return must(await db.from("order_events").select("*").eq("order_id", orderId).order("created_at")).map(toEvent);
    },

    async orderIdsWithNote(orderIds, note) {
      if (!orderIds.length) return [];
      const rows = must(await db.from("order_events").select("order_id").in("order_id", orderIds).eq("note", note)) as Row[];
      return [...new Set(rows.map((r) => r.order_id as string))];
    },

    async saveInspection(ins) {
      return toInspection(must(await db.from("inspections").upsert(toRow(ins), { onConflict: "order_id" }).select().single()));
    },
    async getInspection(orderId) {
      const r = must(await db.from("inspections").select("*").eq("order_id", orderId).maybeSingle());
      return r ? toInspection(r) : null;
    },

    async listClosedDates() {
      return must(await db.from("closed_dates").select("date")).map((r: Row) => r.date as string);
    },

    async recordLoginFailure(ip) {
      must(await db.from("login_failures").insert({ ip }));
    },
    async countLoginFailures(ip, sinceIso) {
      const res = await db.from("login_failures").select("id", { count: "exact", head: true }).eq("ip", ip).gte("at", sinceIso);
      if (res.error) throw new Error(res.error.message);
      return res.count ?? 0;
    },

    async createInquiry(input) {
      return toInquiry(must(await db.from("inquiries").insert(toRow(input)).select().single()));
    },
    async getInquiry(id) {
      const r = must(await db.from("inquiries").select("*").eq("id", id).maybeSingle());
      return r ? toInquiry(r) : null;
    },
    async listInquiries(opts) {
      let q = db.from("inquiries").select("*").order("created_at", { ascending: false }).limit(300);
      if (opts?.customerId) q = q.eq("customer_id", opts.customerId);
      if (opts?.status) q = q.eq("status", opts.status);
      return must(await q).map(toInquiry);
    },
    async answerInquiry(id, answer) {
      return toInquiry(
        must(await db.from("inquiries").update({ answer, status: "answered", answered_at: new Date().toISOString() }).eq("id", id).select().single()),
      );
    },

    async addNotification(log) {
      must(await db.from("notifications").insert(toRow(log)));
    },
    async listNotifications(opts) {
      let q = db.from("notifications").select("*").order("created_at");
      if (opts.orderId) q = q.eq("order_id", opts.orderId);
      if (opts.inquiryId) q = q.eq("inquiry_id", opts.inquiryId);
      return must(await q).map(toNotification);
    },

    async savePushSubscription(sub) {
      must(await db.from("push_subscriptions").upsert(toRow(sub), { onConflict: "endpoint" }));
    },
    async listPushSubscriptions(who) {
      const q = db.from("push_subscriptions").select("*");
      return must(await ("admin" in who ? q.eq("admin", true) : q.eq("customer_id", who.customerId))).map(
        (r: Row): PushSubscriptionRecord => ({
          id: r.id as string,
          customerId: (r.customer_id as string) ?? null,
          admin: !!r.admin,
          endpoint: r.endpoint as string,
          p256dh: r.p256dh as string,
          auth: r.auth as string,
          userAgent: (r.user_agent as string) ?? null,
          createdAt: r.created_at as string,
        }),
      );
    },
    async deletePushSubscription(endpoint) {
      must(await db.from("push_subscriptions").delete().eq("endpoint", endpoint));
    },

    async listMarketPosts(opts) {
      const q = db.from("market_posts").select("*").order("created_at", { ascending: false }).limit(200);
      return must(await (opts?.visibleOnly ? q.eq("hidden", false) : q)).map(toMarketPost);
    },
    async createMarketPost(input) {
      return toMarketPost(await withoutNew0013(toRow(input), (row) => db.from("market_posts").insert(row).select().single()));
    },
    async updateMarketPost(id, patch) {
      return toMarketPost(await withoutNew0013(toRow(patch), (row) => db.from("market_posts").update(row).eq("id", id).select().single()));
    },
    async deleteMarketPost(id) {
      must(await db.from("market_posts").delete().eq("id", id));
    },

    async createQuote(input) {
      return toQuote(must(await db.from("quotes").insert(toRow(input)).select().single()));
    },
    async getQuote(id) {
      const r = must(await db.from("quotes").select("*").eq("id", id).maybeSingle());
      return r ? toQuote(r) : null;
    },
    async listQuotes(opts) {
      let q = db.from("quotes").select("*").order("created_at", { ascending: false }).limit(300);
      if (opts?.customerId) q = q.eq("customer_id", opts.customerId);
      if (opts?.statuses) q = q.in("status", opts.statuses);
      return must(await q).map(toQuote);
    },
    async addTrafficEvent(e) {
      must(await db.from("traffic_events").insert({ source: e.source, kind: e.kind }));
    },
    async listTrafficEvents(sinceIso) {
      // 많아도 화면에 필요한 건 개수뿐이라 최근 것부터 넉넉히 읽는다
      const rows = must(
        await db.from("traffic_events").select("source, kind, created_at").gte("created_at", sinceIso).order("created_at", { ascending: false }).limit(20000),
      ) as Row[];
      return rows.map((r) => ({ source: r.source as string, kind: r.kind as TrafficEvent["kind"], createdAt: r.created_at as string }));
    },
    async addPageView(v) {
      must(await db.from("page_views").insert({ path: v.path, vid: v.vid, ref: v.ref, device: v.device, member: v.member }));
    },
    async listPageViews(sinceIso) {
      // Supabase 는 한 번에 1000줄까지만 준다 → 1000줄씩 나눠 읽는다 (최대 5만)
      const rows: Row[] = [];
      for (let from = 0; from < 50000; from += 1000) {
        const page = must(
          await db
            .from("page_views")
            .select("path, vid, ref, device, member, created_at")
            .gte("created_at", sinceIso)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(from, from + 999),
        ) as Row[];
        rows.push(...page);
        if (page.length < 1000) break;
      }
      return rows.map((r) => ({
        path: r.path as string,
        vid: r.vid as string,
        ref: (r.ref as string) ?? null,
        device: r.device as PageView["device"],
        member: !!r.member,
        createdAt: r.created_at as string,
      }));
    },
    async createCoupon(input) {
      return toCoupon(must(await db.from("coupons").insert(toRow(input)).select().single()));
    },
    async listCoupons(opts) {
      let q = db.from("coupons").select("*").order("created_at").limit(500);
      if (opts.customerId) q = q.eq("customer_id", opts.customerId);
      if (opts.unit) q = q.eq("dong", opts.unit.dong).eq("ho", opts.unit.ho);
      if (opts.kind) q = q.eq("kind", opts.kind);
      if (opts.refId) q = q.eq("ref_id", opts.refId);
      return must(await q).map(toCoupon);
    },
    async claimCoupon(id, orderId) {
      // 아직 안 쓴 쿠폰만 바꾼다 (두 번 눌러도 한 번만 쓰이게)
      const rows = must(await db.from("coupons").update({ order_id: orderId, used_at: new Date().toISOString() }).eq("id", id).is("order_id", null).select("id")) as Row[];
      return rows.length > 0;
    },
    async releaseCoupon(id) {
      must(await db.from("coupons").update({ order_id: null, used_at: null }).eq("id", id));
    },
    async getRefCode(customerId) {
      const r = must(await db.from("ref_codes").select("code").eq("customer_id", customerId).maybeSingle()) as Row | null;
      return r ? (r.code as string) : null;
    },
    async createRefCode(customerId, code) {
      const res = await db.from("ref_codes").insert({ code, customer_id: customerId });
      if (res.error) {
        if (res.error.code === "23505") return false;
        throw new Error(res.error.message);
      }
      return true;
    },
    async findRefOwner(code) {
      const r = must(await db.from("ref_codes").select("customer_id").eq("code", code).maybeSingle()) as Row | null;
      return r ? (r.customer_id as string) : null;
    },
    async updateQuote(id, patch) {
      return toQuote(must(await db.from("quotes").update({ ...toRow(patch), updated_at: new Date().toISOString() }).eq("id", id).select().single()));
    },
  };
}
