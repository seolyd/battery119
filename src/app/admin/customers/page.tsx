import Link from "next/link";
import { toSeoulDate } from "@/components/ui";
import type { Customer } from "@/lib/domain";
import { groupByDong, matchMember, memberStats, since } from "@/lib/members";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const VIEWS = [
  { key: "all", label: "전체 (동별)" },
  { key: "new", label: "신규 가입" },
];

const NEW_RANGES = [
  { days: 1, label: "오늘" },
  { days: 7, label: "7일" },
  { days: 30, label: "30일" },
];

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ view?: string; dong?: string; q?: string; days?: string }> }) {
  const sp = await searchParams;
  const view = sp.view === "new" ? "new" : "all";
  const days = NEW_RANGES.some((r) => String(r.days) === sp.days) ? Number(sp.days) : 7;
  const q = (sp.q ?? "").trim().slice(0, 30);
  const store = getStore();
  const [all, orders] = await Promise.all([store.listAllCustomers(), store.listOrders()]);

  // 회원별 주문 수 (취소 제외)
  const orderCount = new Map<string, number>();
  for (const o of orders) if (o.status !== "CANCELED") orderCount.set(o.customerId, (orderCount.get(o.customerId) ?? 0) + 1);

  const stats = memberStats(all);
  const weekAgo = since(7);
  const dongs = groupByDong(all).map((g) => ({ dong: g.dong, members: g.members }));
  const dong = dongs.some((d) => d.dong === sp.dong) ? sp.dong! : "";
  const found = all.filter((c) => matchMember(c, q) && (!dong || c.dong === dong));
  const link = (p: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const next = { view, dong, q, days: view === "new" ? days : undefined, ...p };
    for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== "" && !(k === "view" && v === "all")) u.set(k, String(v));
    const s = u.toString();
    return `/admin/customers${s ? `?${s}` : ""}`;
  };

  const row = (c: Customer, showUnit: boolean) => (
    <li key={c.id} className="mem-row">
      <div className="mem-main">
        <b>
          {showUnit && (
            <span className="mono">
              {c.dong}동 {c.ho}호 ·{" "}
            </span>
          )}
          {c.name || "이름 없음"}
        </b>
        <span className="mono small">{c.phone || "번호 없음 (예전 계정)"}</span>
      </div>
      <div className="mem-side small muted">
        {c.createdAt >= weekAgo && <span className="badge">NEW</span>}
        {c.kakaoLinkedAt && <span className="badge ok">카톡</span>}
        <span>가입 {toSeoulDate(c.createdAt)}</span>
        <span>주문 {orderCount.get(c.id) ?? 0}건</span>
      </div>
    </li>
  );

  return (
    <>
      <h1 className="h2">회원 관리</h1>

      <div className="mem-stats">
        <div>
          <span>전체 회원</span>
          <b>{stats.total}명</b>
          <small>{stats.households}세대</small>
        </div>
        <div>
          <span>오늘 가입</span>
          <b>{stats.today}명</b>
        </div>
        <div>
          <span>7일</span>
          <b>{stats.week}명</b>
        </div>
        <div>
          <span>30일</span>
          <b>{stats.month}명</b>
        </div>
      </div>

      <div className="seg">
        {VIEWS.map((v) => (
          <Link key={v.key} href={link({ view: v.key })} aria-current={v.key === view ? "true" : undefined}>
            {v.label}
          </Link>
        ))}
      </div>

      <form className="mem-search" action="/admin/customers">
        {view === "new" && <input type="hidden" name="view" value="new" />}
        {view === "new" && <input type="hidden" name="days" value={days} />}
        <select name="dong" defaultValue={dong} aria-label="동">
          <option value="">모든 동</option>
          {dongs.map((d) => (
            <option key={d.dong} value={d.dong}>
              {d.dong}동 ({d.members}명)
            </option>
          ))}
        </select>
        <input name="q" defaultValue={q} placeholder="이름·번호 뒷자리·호수" aria-label="찾기" />
        <button className="btn sm">찾기</button>
      </form>

      {view === "new" ? (
        <NewMembers list={found} days={days} link={link} row={row} />
      ) : found.length === 0 ? (
        <p className="muted" style={{ textAlign: "center", padding: "24px 0" }}>
          {all.length ? "찾는 회원이 없어요." : "아직 가입한 회원이 없어요."}
        </p>
      ) : (
        groupByDong(found).map((g) => (
          <section key={g.dong} className="panel">
            <h2>
              <span>{g.dong}동</span>
              <span className="small muted">
                {g.households.length}세대 · {g.members}명
              </span>
            </h2>
            <div className="body">
              {g.households.map((h) => (
                <div key={h.ho} className="mem-unit">
                  <div className="row">
                    <b className="mono">{h.ho}호</b>
                    <span className="small muted">{h.members.length > 1 ? `회원 ${h.members.length}명 · 번호로 구분` : "회원 1명"}</span>
                  </div>
                  <ul className="mem-list">{h.members.map((c) => row(c, false))}</ul>
                </div>
              ))}
            </div>
          </section>
        ))
      )}
      <p className="small muted">한 집(동·호수)에 최대 3명까지 따로 가입할 수 있어요. 같은 집이라도 휴대폰 번호가 다르면 다른 회원이에요. 쿠폰은 집마다 한 번이에요.</p>
    </>
  );
}

function NewMembers({
  list,
  days,
  link,
  row,
}: {
  list: Customer[];
  days: number;
  link: (p: Record<string, string | number | undefined>) => string;
  row: (c: Customer, showUnit: boolean) => React.ReactNode;
}) {
  const from = since(days);
  const recent = list.filter((c) => c.createdAt >= from).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <div className="seg seg3">
        {NEW_RANGES.map((r) => (
          <Link key={r.days} href={link({ days: r.days })} aria-current={r.days === days ? "true" : undefined}>
            {r.label}
          </Link>
        ))}
      </div>
      {recent.length === 0 ? (
        <p className="muted" style={{ textAlign: "center", padding: "24px 0" }}>
          이 기간에 새로 가입한 회원이 없어요.
        </p>
      ) : (
        <section className="panel">
          <h2>
            <span>새로 가입한 회원</span>
            <span className="small muted">{recent.length}명 · 최근 가입 순</span>
          </h2>
          <div className="body">
            <ul className="mem-list">{recent.map((c) => row(c, true))}</ul>
          </div>
        </section>
      )}
    </>
  );
}
