import Link from "next/link";
import { appUrl } from "@/lib/notify";
import { getStore } from "@/lib/store";
import { SUGGESTED_SOURCES, summarize, TRAFFIC_KINDS, TRAFFIC_LABEL } from "@/lib/traffic";

export const dynamic = "force-dynamic";

const RANGES = [
  { days: 1, label: "오늘" },
  { days: 7, label: "7일" },
  { days: 30, label: "30일" },
];

export default async function AdminTraffic({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days: d } = await searchParams;
  const days = RANGES.some((r) => String(r.days) === d) ? Number(d) : 7;
  // 오늘 = 서울 날짜 0시부터
  const since =
    days === 1
      ? new Date(new Date(new Date().getTime() + 9 * 3600_000).toISOString().slice(0, 10) + "T00:00:00+09:00").toISOString()
      : new Date(Date.now() - days * 86400_000).toISOString();
  let rows: ReturnType<typeof summarize> = [];
  let failed = false;
  try {
    rows = summarize(await getStore().listTrafficEvents(since));
  } catch {
    failed = true;
  }
  const base = appUrl();
  const label = new Map(SUGGESTED_SOURCES.map((s) => [s.source, s.label]));

  return (
    <>
      <h1 className="h2">유입 경로</h1>
      <p className="small muted">
        광고·포스터 링크 끝에 <b>?from=이름</b>을 붙이면, 그 링크로 들어온 사람의 방문·가입·신청·견적 문의를 따로 세요. 한 번 들어온 휴대폰은 90일 동안 같은 출처로 세요.
      </p>
      {failed && (
        <div className="alert err">
          <b>유입 경로 표(0015)가 아직 없어요.</b> Supabase SQL Editor 에서 0015 SQL 을 실행해 주세요.
        </div>
      )}

      <div className="seg seg3">
        {RANGES.map((r) => (
          <Link key={r.days} href={`/admin/traffic?days=${r.days}`} aria-current={r.days === days ? "true" : undefined}>
            {r.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="muted" style={{ textAlign: "center", padding: "24px 0" }}>
          아직 기록이 없어요.
        </p>
      ) : (
        <div className="ocard" style={{ padding: 0, overflowX: "auto" }}>
          <table className="tr-table">
            <thead>
              <tr>
                <th>출처</th>
                {TRAFFIC_KINDS.map((k) => (
                  <th key={k}>{TRAFFIC_LABEL[k]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.source}>
                  <td>
                    <b>{label.get(r.source) ?? r.source}</b>
                    {label.has(r.source) && <span className="small muted"> {r.source}</span>}
                  </td>
                  {TRAFFIC_KINDS.map((k) => (
                    <td key={k}>{r.counts[k]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted" style={{ margin: 0 }}>
        출처 없이 들어온 사람(주소를 직접 친 경우 등)은 세지 않아요.
      </p>

      <div className="label">링크 만들기</div>
      <div className="ocard" style={{ gap: 8 }}>
        {SUGGESTED_SOURCES.map((s) => (
          <div key={s.source} className="tr-link">
            <span className="small muted">{s.label}</span>
            <span className="mono small">
              {base}/?from={s.source}
            </span>
          </div>
        ))}
        <p className="small muted" style={{ margin: 0 }}>
          다른 곳에 쓸 때는 영문 소문자·숫자로 새 이름을 붙이면 돼요. 예) ?from=flyer1
        </p>
      </div>
    </>
  );
}
