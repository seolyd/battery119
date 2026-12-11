import { payAmount } from "@/lib/coupon";
import Link from "next/link";
import { StatusBadge, toSeoulDate } from "@/components/ui";
import { formatWon, PAYMENT_REPORT_NOTE, STATUS_LABEL, type OrderStatus } from "@/lib/domain";
import { formatDay } from "@/lib/schedule";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const FILTERS: { key: string; label: string; statuses?: OrderStatus[] }[] = [
  { key: "open", label: "진행 중", statuses: ["REQUESTED", "PAYMENT_PENDING", "PAID", "PICKED_UP", "AT_PARTNER", "REPAIRING", "QC", "NOT_REPAIRABLE", "DELIVERY_SCHEDULED", "AS_REQUESTED"] },
  ...(["REQUESTED", "PAYMENT_PENDING", "PAID", "AT_PARTNER", "QC", "DELIVERY_SCHEDULED"] as OrderStatus[]).map((s) => ({ key: s, label: STATUS_LABEL[s], statuses: [s] })),
  { key: "done", label: "완료·취소", statuses: ["DELIVERED", "CANCELED"] },
  { key: "all", label: "전체" },
];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "open" } = await searchParams;
  const f = FILTERS.find((x) => x.key === status) ?? FILTERS[0];
  const statuses = f.key === "AT_PARTNER" ? (["PICKED_UP", "AT_PARTNER", "REPAIRING"] as OrderStatus[]) : f.statuses;
  const store = getStore();
  const orders = await store.listOrders({ statuses });
  const pendingIds = orders.filter((o) => o.status === "PAYMENT_PENDING").map((o) => o.id);
  const reported = new Set(await store.orderIdsWithNote(pendingIds, PAYMENT_REPORT_NOTE));

  return (
    <>
      <h1 className="h2">주문</h1>
      <nav className="filters" aria-label="상태">
        {FILTERS.map((x) => (
          <Link key={x.key} href={`/admin/orders?status=${x.key}`} aria-current={x.key === f.key ? "true" : undefined}>
            {x.label}
          </Link>
        ))}
      </nav>
      <div className="olist">
        {orders.map((o) => (
          <Link key={o.id} href={`/admin/orders/${o.id}`} className="ocard">
            <div className="top">
              <span className="dong">{o.dong}</span>
              <b>
                {o.category === "knife" ? "칼갈이" : o.brand} {o.modelName}
              </b>
              <StatusBadge status={o.status} kind={o.category} admin />
            </div>
            {reported.has(o.id) && <span className="badge ok" style={{ alignSelf: "flex-start" }}>고객이 입금 완료를 눌렀어요</span>}
            <div className="meta">
              <span>
                {o.ho}호 · <span className="mono">{o.orderNo}</span>
              </span>
              <b className="mono" style={{ color: "var(--fg)" }}>
                {o.price != null ? formatWon(payAmount(o)!) : "견적 전"}
              </b>
            </div>
            <div className="meta">
              <span>
                {o.pickupDate && `수거 ${formatDay(o.pickupDate)}`}
                {o.deliveryDate && ` · 배송 ${formatDay(o.deliveryDate)}`}
              </span>
              <span>신청 {formatDay(toSeoulDate(o.createdAt))}</span>
            </div>
          </Link>
        ))}
        {!orders.length && <div className="card flat muted" style={{ textAlign: "center" }}>해당하는 주문이 없어요.</div>}
      </div>
    </>
  );
}
