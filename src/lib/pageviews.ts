// 간단한 방문 기록 (GA 비슷한 기본 기능): 어떤 화면을, 몇 명이, 몇 번 봤는지.
// 개인 정보는 남기지 않는다: 브라우저마다 만든 무작위 번호, 화면 주소(번호·코드는 가림), 들어온 사이트 이름, 기기 종류, 로그인 여부, 시각만.

export type Device = "mobile" | "pc" | "app";
export const DEVICE_LABEL: Record<Device, string> = { mobile: "휴대폰 브라우저", pc: "PC", app: "설치한 앱" };

export interface PageView {
  path: string;
  /** 브라우저마다 만든 무작위 번호 (사람을 알 수 없음) */
  vid: string;
  /** 다른 사이트에서 들어왔으면 그 사이트 이름 (예: daangn.com), 아니면 null */
  ref: string | null;
  device: Device;
  member: boolean;
  createdAt: string;
}

export const cleanVid = (v: unknown): string | null => (typeof v === "string" && /^[a-zA-Z0-9]{8,32}$/.test(v) ? v : null);

/** 주소 속 번호·코드는 가려서 같은 종류의 화면끼리 묶는다 */
export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.length > 300) return null;
  let p = raw.split(/[?#]/)[0] || "/";
  if (p.length > 1) p = p.replace(/\/+$/, "");
  if (p.startsWith("/admin") || p.startsWith("/api")) return null;
  p = p
    .replace(/^\/s\/[^/]+/, "/s/[코드]")
    .replace(/^\/orders\/[^/]+/, "/orders/[주문]")
    .replace(/^\/r\/[^/]+/, "/r/[초대]")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "[id]");
  return p.slice(0, 120);
}

export function deviceOf(ua: string, standalone: boolean): Device {
  if (standalone) return "app";
  return /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? "mobile" : "pc";
}

export function isBot(ua: string): boolean {
  return !ua || /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse/i.test(ua);
}

/** 다른 사이트에서 왔으면 사이트 이름 (www. 뺌). 우리 사이트나 없음이면 null */
export function refHost(ref: unknown, ownHost: string): string | null {
  if (typeof ref !== "string" || !ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^www\./, "").toLowerCase();
    const own = ownHost.replace(/^www\./, "").toLowerCase().split(":")[0];
    if (!h || h === own || h.endsWith(".netlify.app") || h === "localhost") return null;
    return h.slice(0, 60);
  } catch {
    return null;
  }
}

/** 화면 이름 (관리자 화면에서 보기 쉽게) */
const PAGE_LABEL: Record<string, string> = {
  "/": "첫 화면",
  "/login": "로그인·가입",
  "/order": "서비스 신청",
  "/orders": "내 신청 목록",
  "/orders/[주문]": "신청 상세",
  "/prices": "가격표",
  "/quote": "견적 문의",
  "/quote/new": "견적 문의 쓰기",
  "/market": "단지 당근",
  "/help": "문의하기",
  "/me": "내 정보",
  "/install": "앱 설치 안내",
  "/s/[코드]": "문자 링크 화면",
};
export const pageLabel = (p: string) => PAGE_LABEL[p] ?? "";

const seoulHour = (iso: string) => (new Date(iso).getUTCHours() + 9) % 24;

function top<T extends string>(m: Map<T, { views: number; vids: Set<string> }>, n: number) {
  return [...m.entries()]
    .map(([key, v]) => ({ key, views: v.views, visitors: v.vids.size }))
    .sort((a, b) => b.views - a.views || b.visitors - a.visitors)
    .slice(0, n);
}

export function summarizeViews(views: PageView[]) {
  const visitors = new Set<string>();
  const members = new Set<string>();
  const hourly = Array.from({ length: 24 }, () => ({ views: 0, vids: new Set<string>() }));
  const pages = new Map<string, { views: number; vids: Set<string> }>();
  const refs = new Map<string, { views: number; vids: Set<string> }>();
  const devices = new Map<Device, { views: number; vids: Set<string> }>();
  const add = <K extends string>(m: Map<K, { views: number; vids: Set<string> }>, k: K, vid: string) => {
    const e = m.get(k) ?? { views: 0, vids: new Set<string>() };
    e.views++;
    e.vids.add(vid);
    m.set(k, e);
  };
  for (const v of views) {
    visitors.add(v.vid);
    if (v.member) members.add(v.vid);
    const h = hourly[seoulHour(v.createdAt)];
    h.views++;
    h.vids.add(v.vid);
    add(pages, v.path, v.vid);
    add(refs, v.ref ?? "(직접·앱 안 이동)", v.vid);
    add(devices, v.device, v.vid);
  }
  return {
    views: views.length,
    visitors: visitors.size,
    members: members.size,
    perVisitor: visitors.size ? Math.round((views.length / visitors.size) * 10) / 10 : 0,
    hourly: hourly.map((h, hour) => ({ hour, views: h.views, visitors: h.vids.size })),
    pages: top(pages, 20),
    refs: top(refs, 10),
    devices: top(devices, 3),
  };
}
