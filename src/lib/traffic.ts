// 어디서 들어왔는지(유입 경로) 재기.
// 광고·포스터 링크에 ?from=daangn 처럼 붙이면, 그 브라우저에 출처를 90일 기억해 두고
// 방문·가입·주문·견적 문의를 출처별로 센다. 개인 정보는 남기지 않는다 (출처와 종류, 시각만).

export const TRAFFIC_COOKIE = "ourdanji_from";
export const TRAFFIC_DAYS = 90;

export type TrafficKind = "visit" | "signup" | "order" | "quote";
export const TRAFFIC_KINDS: TrafficKind[] = ["visit", "signup", "order", "quote"];
export const TRAFFIC_LABEL: Record<TrafficKind, string> = { visit: "방문", signup: "가입", order: "서비스 신청", quote: "견적 문의" };

export interface TrafficEvent {
  source: string;
  kind: TrafficKind;
  createdAt: string;
}

/** 출처 이름은 영문 소문자·숫자·-·_ 30자까지만 받는다 (예: daangn, poster, cafe) */
export function cleanSource(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  return /^[a-z0-9_-]{1,30}$/.test(s) ? s : null;
}

/** 관리자 화면에 보여 줄 추천 출처 */
export const SUGGESTED_SOURCES: { source: string; label: string }[] = [
  { source: "daangn", label: "당근 광고" },
  { source: "daangn-biz", label: "당근 비즈프로필 소식" },
  { source: "poster", label: "단지 게시판 포스터 QR" },
  { source: "elevator", label: "엘리베이터 게시물 QR" },
  { source: "shop", label: "상가 업체 QR" },
  { source: "cafe", label: "입주민 카페" },
  { source: "kakao", label: "카카오톡 채널" },
];

/** 출처별 · 종류별 개수 (많은 순) */
export function summarize(events: TrafficEvent[]): { source: string; counts: Record<TrafficKind, number> }[] {
  const by = new Map<string, Record<TrafficKind, number>>();
  for (const e of events) {
    const c = by.get(e.source) ?? { visit: 0, signup: 0, order: 0, quote: 0 };
    c[e.kind]++;
    by.set(e.source, c);
  }
  return [...by.entries()]
    .map(([source, counts]) => ({ source, counts }))
    .sort((a, b) => b.counts.signup - a.counts.signup || b.counts.visit - a.counts.visit || a.source.localeCompare(b.source));
}
