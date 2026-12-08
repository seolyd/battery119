import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import {
  customerStepIndex,
  STATUS_LABEL,
  customerStatusLabel,
  customerSteps,
  type OrderKind,
  type Order,
  type OrderStatus,
} from "@/lib/domain";

/** 위쪽 막대의 [내 정보] 버튼 (아래 메뉴에서 위로 옮겼다) */
export function MeLink() {
  return (
    <Link href="/me" className="me-link" aria-label="내 정보" title="내 정보">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />
      </svg>
    </Link>
  );
}

export function AppBar({ title, back, sub, me = true }: { title: string; back?: string; sub?: string; /** 오른쪽에 [내 정보] 버튼 */ me?: boolean }) {
  return (
    <header className="appbar">
      {back && (
        <Link className="back" href={back} aria-label="뒤로">
          ‹
        </Link>
      )}
      <span className="title">{title}</span>
      {sub && <span className="sub">{sub}</span>}
      {me && <MeLink />}
    </header>
  );
}

/** 첫 화면 서비스 메뉴 아이콘 */
export function ServiceIcon({ kind }: { kind: "battery" | "knife" }) {
  return kind === "battery" ? (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <rect width="60" height="60" rx="16" fill="var(--accent-soft)" />
      <rect x="24" y="11" width="12" height="5" rx="2" fill="var(--accent)" />
      <rect x="17" y="16" width="26" height="34" rx="6" fill="var(--surface)" stroke="var(--accent)" strokeWidth="3.5" />
      <path d="M33 21l-9 13h6l-3 11 10-14h-6z" fill="var(--accent)" />
    </svg>
  ) : (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <rect width="60" height="60" rx="16" fill="var(--leaf-soft)" />
      <path d="M15 43L41 15c3.5 3.5 4.5 10 0 14.5L23 47z" fill="var(--surface)" stroke="var(--leaf)" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M23 47l-6 6" stroke="var(--leaf)" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M45 37l3-3M47 43l4-1M41 41l2 4" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function KindIcon({ kind }: { kind: OrderKind }) {
  if (kind === "knife")
    return (
      <svg viewBox="0 0 56 56" aria-hidden="true">
        <rect width="56" height="56" rx="14" fill="var(--leaf-soft)" />
        <path d="M14 40L38 14c3 3 4 9 0 13L22 44z" fill="var(--surface)" stroke="var(--leaf)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M22 44l-6 6" stroke="var(--leaf)" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  return kind === "cordless" ? (
    <svg viewBox="0 0 56 56" aria-hidden="true">
      <rect width="56" height="56" rx="14" fill="var(--accent-soft)" />
      <path d="M33 9l-9 30" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" fill="none" />
      <rect x="28" y="7" width="12" height="9" rx="3" fill="var(--accent)" />
      <rect x="14" y="38" width="20" height="8" rx="4" fill="var(--accent)" />
      <rect x="31" y="18" width="7" height="11" rx="2" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
    </svg>
  ) : (
    <svg viewBox="0 0 56 56" aria-hidden="true">
      <rect width="56" height="56" rx="14" fill="var(--ok-soft)" />
      <circle cx="28" cy="29" r="16" fill="none" stroke="var(--ok)" strokeWidth="4" />
      <circle cx="28" cy="23" r="4" fill="var(--ok)" />
      <path d="M17 34h22" stroke="var(--ok)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const TONE: Partial<Record<OrderStatus, string>> = {
  DELIVERED: "ok",
  CANCELED: "mute",
  NOT_REPAIRABLE: "warn",
  REQUESTED: "warn",
  AS_REQUESTED: "warn",
};

const ADMIN_KNIFE_LABEL: Partial<Record<OrderStatus, string>> = { REQUESTED: "견적 확인 중", REPAIRING: "연마 중", QC: "마무리 점검", NOT_REPAIRABLE: "연마 불가" };

export function StatusBadge({ status, admin = false, kind = "cordless" }: { status: OrderStatus; admin?: boolean; kind?: OrderKind }) {
  const label = admin ? (kind === "knife" ? ADMIN_KNIFE_LABEL[status] : undefined) ?? STATUS_LABEL[status] : customerStatusLabel(status, kind);
  return <span className={`badge ${TONE[status] ?? ""}`}>{label}</span>;
}

export function CustomerTimeline({ order, afterPayment }: { order: Order; afterPayment?: ReactNode }) {
  const cur = customerStepIndex(order.status);
  const waiting = order.status === "REQUESTED" || order.status === "PAYMENT_PENDING";
  return (
    <div className="tl">
      {customerSteps(order.category).map((s, i) => {
        let state: "done" | "now" | "todo";
        if (waiting) state = i === 0 ? "done" : i === 1 ? "now" : "todo";
        else if (order.status === "CANCELED") state = i === 0 ? "done" : "todo";
        else if (i < cur || (i === cur && (order.status === "DELIVERED" || order.status === "AS_REQUESTED"))) state = "done";
        else state = i === cur ? "now" : "todo";
        const knife = order.category === "knife";
        const label =
          i === 1 && order.status === "REQUESTED"
            ? `${knife ? "칼 확인" : "모델 확인"} 후 견적 안내`
            : i === 1 && waiting
              ? "입금 대기"
              : i === 3 && order.status === "NOT_REPAIRABLE"
                ? knife
                  ? "연마 불가 판정"
                  : "교체 불가 판정"
                : s.label;
        return (
          <Fragment key={s.label}>
            <div className={state}>
              <i />
              {state === "now" ? <b>{label}</b> : <span>{label}</span>}
              <small>{stepDate(order, i)}</small>
            </div>
            {i === 1 && order.status === "PAYMENT_PENDING" && afterPayment && <div className="tl-slot">{afterPayment}</div>}
          </Fragment>
        );
      })}
    </div>
  );
}

function stepDate(o: Order, i: number): string {
  const md = (iso: string | null) => (iso ? `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}` : "");
  if (i === 0) return md(toSeoulDate(o.createdAt));
  if (i === 1) return md(o.paidAt ? toSeoulDate(o.paidAt) : null);
  if (i === 2 && o.pickupDate && customerStepIndex(o.status) < 2) return `${md(o.pickupDate)} 예정`;
  if (i === 6 && o.deliveryDate) return `${md(o.deliveryDate)}`;
  if (i === 7 && o.deliveredAt) return md(toSeoulDate(o.deliveredAt));
  return "";
}

export function toSeoulDate(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));
}

export function toSeoulDateTime(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}
