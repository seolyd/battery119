import Link from "next/link";
import { since } from "@/lib/members";
import { DEVICE_LABEL, pageLabel, summarizeViews, type Device, type PageView } from "@/lib/pageviews";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const RANGES = [
  { key: "today", label: "오늘" },
  { key: "yesterday", label: "어제" },
  { key: "7", label: "7일" },
  { key: "30", label: "30일" },
] as const;
type RangeKey = (typeof RANGES)[number]["key"];

const SHORT_DEVICE: Record<Device, string> = { mobile: "폰", pc: "PC", app: "앱" };
const seoulTime = (iso: string, withDate: boolean) => {
  const t = new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString();
  return (withDate ? `${t.slice(5, 7)}/${t.slice(8, 10)} ` : "") + t.slice(11, 16);
};
const seoulDate = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(0, 10);

export default async function AdminStats({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const { r } = await searchParams;
  const range: RangeKey = RANGES.some((x) => x.key === r) ? (r as RangeKey) : "today";
  const todayStart = since(1);
  const from =
    range === "today" ? todayStart : new Date(new Date(todayStart).getTime() - (range === "yesterday" ? 1 : Number(range) - 1) * 86400_000).toISOString();
  let views: PageView[] = [];
  let failed = false;
  try {
    views = await getStore().listPageViews(from);
  } catch {
    failed = true;
  }
  if (range === "yesterday") views = views.filter((v) => v.createdAt < todayStart);
  const s = summarizeViews(views);
  const hourlyMode = range === "today" || range === "yesterday";

  // 막대 그래프: 오늘·어제는 시간별, 7·30일은 날짜별
  let bars: { label: string; views: number; visitors: number }[];
  if (hourlyMode) {
    bars = s.hourly.map((h) => ({ label: String(h.hour), views: h.views, visitors: h.visitors }));
  } else {
    const days = Number(range);
    const map = new Map<string, { views: number; vids: Set<string> }>();
    for (const v of views) {
      const d = seoulDate(v.createdAt);
      const e = map.get(d) ?? { views: 0, vids: new Set<string>() };
      e.views++;
      e.vids.add(v.vid);
      map.set(d, e);
    }
    bars = Array.from({ length: days }, (_, i) => {
      const d = seoulDate(new Date(Date.now() - (days - 1 - i) * 86400_000).toISOString());
      const e = map.get(d);
      return { label: d.slice(5).replace("-", "/"), views: e?.views ?? 0, visitors: e?.vids.size ?? 0 };
    });
  }
  const maxBar = Math.max(1, ...bars.map((b) => b.views));
  const recent = views.slice(0, 40);

  return (
    <>
      <div className="row">
        <h1 className="h2">방문 기록</h1>
        <Link href="/admin/traffic" className="small">
          광고별 유입 ›
        </Link>
      </div>
      {failed && (
        <div className="alert err">
          <b>방문 기록 표(0017)가 아직 없어요.</b> Supabase SQL Editor 에서 0017 SQL 을 실행해 주세요.
        </div>
      )}

      <div className="seg st-seg">
        {RANGES.map((x) => (
          <Link key={x.key} href={`/admin/stats?r=${x.key}`} aria-current={x.key === range ? "true" : undefined}>
            {x.label}
          </Link>
        ))}
      </div>

      <div className="mem-stats">
        <div>
          <span>방문자</span>
          <b>{s.visitors}</b>
          <small>회원 {s.members}</small>
        </div>
        <div>
          <span>페이지뷰</span>
          <b>{s.views}</b>
        </div>
        <div>
          <span>1명당 화면</span>
          <b>{s.perVisitor}</b>
        </div>
        <div>
          <span>외부 유입</span>
          <b>{s.refs.filter((x) => x.key !== "(직접·앱 안 이동)").reduce((n, x) => n + x.visitors, 0)}</b>
          <small>명</small>
        </div>
      </div>

      <section className="panel">
        <h2>
          <span>{hourlyMode ? "시간별" : "날짜별"} 페이지뷰</span>
          <span className="small muted">막대 위 숫자 = 방문자</span>
        </h2>
        <div className="body">
          <div className={`st-bars${hourlyMode ? " hours" : ""}`}>
            {bars.map((b) => (
              <div key={b.label} className="st-bar" title={`${b.label}${hourlyMode ? "시" : ""} · 페이지뷰 ${b.views} · 방문자 ${b.visitors}`}>
                <small>{b.visitors || ""}</small>
                <i style={{ height: `${(b.views / maxBar) * 100}%` }} />
                <span>{b.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>
          <span>많이 본 화면</span>
          <span className="small muted">페이지뷰 · 방문자</span>
        </h2>
        <div className="body">
          {s.pages.length ? (
            <table className="tr-table">
              <tbody>
                {s.pages.map((p) => (
                  <tr key={p.key}>
                    <td>
                      <b>{pageLabel(p.key) || p.key}</b>
                      {pageLabel(p.key) && <span className="small muted mono"> {p.key}</span>}
                    </td>
                    <td className="mono">{p.views}</td>
                    <td className="mono muted">{p.visitors}명</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <span className="small muted">기록이 없어요.</span>
          )}
        </div>
      </section>

      <div className="cols">
        <section className="panel">
          <h2>들어온 곳</h2>
          <div className="body">
            {s.refs.length ? (
              <table className="tr-table">
                <tbody>
                  {s.refs.map((x) => (
                    <tr key={x.key}>
                      <td>{x.key}</td>
                      <td className="mono">{x.visitors}명</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <span className="small muted">기록이 없어요.</span>
            )}
          </div>
        </section>
        <section className="panel">
          <h2>기기</h2>
          <div className="body">
            {s.devices.length ? (
              <table className="tr-table">
                <tbody>
                  {s.devices.map((x) => (
                    <tr key={x.key}>
                      <td>{DEVICE_LABEL[x.key as Device]}</td>
                      <td className="mono">{x.visitors}명</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <span className="small muted">기록이 없어요.</span>
            )}
          </div>
        </section>
      </div>

      <section className="panel">
        <h2>
          <span>최근 방문 로그</span>
          <span className="small muted">최근 {recent.length}건</span>
        </h2>
        <div className="body" style={{ overflowX: "auto" }}>
          {recent.length ? (
            <table className="tr-table st-log">
              <thead>
                <tr>
                  <th>시각</th>
                  <th>화면</th>
                  <th>방문자</th>
                  <th>기기</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((v, i) => (
                  <tr key={i}>
                    <td className="mono small">{seoulTime(v.createdAt, !hourlyMode)}</td>
                    <td>
                      {pageLabel(v.path) || v.path}
                      {v.ref && <span className="small muted"> ← {v.ref}</span>}
                    </td>
                    <td className="mono small">
                      {v.vid.slice(0, 4)}
                      {v.member ? " · 회원" : ""}
                    </td>
                    <td className="small">{SHORT_DEVICE[v.device]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <span className="small muted">기록이 없어요.</span>
          )}
        </div>
      </section>
      <p className="small muted">
        방문자는 브라우저마다 만든 무작위 번호로 세요 (이름·번호는 남기지 않아요). 같은 사람이 다른 휴대폰이나 브라우저로 오면 따로 세요. 운영자가 로그인한 채로 본 화면과 검색 로봇은 빼요.
      </p>
    </>
  );
}
