// 단지 당근: 파크리오 이웃의 당근 게시글 링크 모음.
// 주민이 문의하기로 링크를 보내면 관리자가 검수한 뒤 올린다. 글 내용은 당근에 있고, 누르면 당근이 열린다.

export type MarketStatus = "selling" | "reserved" | "done";

export const MARKET_STATUS_LABEL: Record<MarketStatus, string> = {
  selling: "판매중",
  reserved: "예약중",
  done: "거래완료",
};

export interface MarketPost {
  id: string;
  /** 당근 게시글 주소 (https://www.daangn.com/...) */
  url: string;
  title: string;
  /** 원. 나눔이면 0, 모르면 null */
  price: number | null;
  /** 동네 이름 (예: 잠실4동) */
  place: string | null;
  imageUrl: string | null;
  status: MarketStatus;
  /** 숨기면 주민 화면에 안 보인다 */
  hidden: boolean;
  /** 주민이 직접 올린 글이면 그 고객 ID, 관리자가 올렸으면 null */
  customerId: string | null;
  /** 단지 당근에 올린 시각 */
  createdAt: string;
  /** 당근에 실제로 글을 올린 시각. 아직 못 읽었으면 null */
  postedAt: string | null;
  /** 관리자가 [당근에서 상태 확인]으로 마지막에 확인한 시각 */
  checkedAt: string | null;
  /** 당근에서 글이 지워졌다 (확인할 때 페이지가 없었다) */
  gone: boolean;
}

export type NewMarketPost = Pick<MarketPost, "url"> &
  Partial<Pick<MarketPost, "title" | "price" | "place" | "imageUrl" | "status" | "hidden" | "customerId" | "postedAt">>;

/** 한 사람이 하루에 올릴 수 있는 글 수 */
export const MARKET_DAILY_LIMIT = 3;

/** 사진 주소에서 사진 자체를 가리키는 부분 (같은 글을 다른 주소로 또 올렸는지 확인용) */
export const imageKey = (url: string | null): string | null => {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.hostname + u.pathname;
  } catch {
    return null;
  }
};
export type MarketPostPatch = Partial<
  Pick<MarketPost, "title" | "price" | "place" | "imageUrl" | "status" | "hidden" | "postedAt" | "checkedAt" | "gone">
>;

export const isMarketStatus = (v: unknown): v is MarketStatus => v === "selling" || v === "reserved" || v === "done";

/**
 * "당근에서 이 글을 확인해보세요!\nhttps://www.daangn.com/articles/123?share=true" 처럼
 * 공유 문구째로 붙여 넣어도 당근 주소만 뽑는다. 당근 주소가 아니면 null.
 */
export function extractDaangnUrl(text: string): string | null {
  for (const m of text.matchAll(/https?:\/\/[^\s<>"']+/g)) {
    let u: URL;
    try {
      u = new URL(m[0]);
    } catch {
      continue;
    }
    const host = u.hostname.toLowerCase();
    if (host !== "daangn.com" && !host.endsWith(".daangn.com")) continue;
    u.protocol = "https:";
    // 공유 표시(?share=true)나 추적값은 떼고 글 주소만 남긴다
    if (/\/articles\/\d+/.test(u.pathname)) u.search = "";
    u.hash = "";
    return u.toString();
  }
  return null;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .trim();

function metaContent(html: string, key: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = /\b(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (name?.toLowerCase() !== key) continue;
    const content = /\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.[1];
    if (content) return decode(content);
  }
  return null;
}

function priceFrom(text: string | null): number | null {
  if (!text) return null;
  if (/나눔/.test(text)) return 0;
  const m = /([\d,]{1,12})\s*원/.exec(text);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/**
 * 당근 사진 주소를 목록용 정사각형 썸네일 주소로 바꾼다.
 * 링크 미리보기용 사진(s=1200x630&t=cover)은 가로로 잘려 있어서 정사각형 칸에 넣으면 확대돼 보인다.
 * 당근 앱 목록과 같은 주소(s=300x300&t=crop)를 쓴다. 당근 사진이 아니면 그대로 둔다.
 */
export function daangnThumb(url: string | null): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  if (u.protocol !== "https:" || !/(^|\.)[a-z0-9-]*karroter\.net$/.test(u.hostname)) return url;
  u.search = "?q=82&s=300x300&t=crop&service=webapp&f=webp";
  return u.toString();
}

/** 당근 글 페이지의 상품 정보(JSON-LD Product) */
function jsonLdProduct(html: string): { name: string | null; price: number | null; availability: string | null } | null {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(m[1]);
    } catch {
      continue;
    }
    const items = Array.isArray(data) ? data : [data];
    for (const it of items as Record<string, unknown>[]) {
      if (!it || it["@type"] !== "Product") continue;
      const offers = (Array.isArray(it.offers) ? it.offers[0] : it.offers) as Record<string, unknown> | undefined;
      const price = offers?.price !== undefined ? Math.round(Number(offers.price)) : NaN;
      return {
        name: typeof it.name === "string" && it.name.trim() ? it.name.trim() : null,
        price: Number.isFinite(price) ? price : null,
        availability: typeof offers?.availability === "string" ? offers.availability : null,
      };
    }
  }
  return null;
}

/** schema.org 판매 상태 → 단지 당근 상태 */
function statusFrom(availability: string | null): MarketStatus | null {
  if (!availability) return null;
  const a = availability.replace(/^https?:\/\/schema\.org\//, "");
  if (a === "InStock" || a === "OnlineOnly" || a === "InStoreOnly") return "selling";
  if (a === "LimitedAvailability" || a === "PreOrder" || a === "PreSale" || a === "BackOrder" || a === "Reserved") return "reserved";
  if (a === "SoldOut" || a === "OutOfStock" || a === "Discontinued") return "done";
  return null;
}

/** 당근 페이지 데이터의 상품 상태: Ongoing(판매중) · Reserved(예약중) · Closed(거래완료) */
function productStatus(raw: string | undefined): MarketStatus | null {
  if (!raw) return null;
  const a = raw.toLowerCase();
  if (a === "ongoing" || a === "onsale" || a === "selling") return "selling";
  if (a === "reserved") return "reserved";
  if (a === "closed" || a === "completed" || a === "soldout" || a === "done" || a === "traded") return "done";
  return null;
}

/** 페이지 데이터에서 이 글의 상품 부분 ("product":{"id":"/kr/buy-sell/...) 의 상태와 올린 시각 */
function productData(html: string): { status: MarketStatus | null; postedAt: string | null } {
  const i = html.indexOf('"product":{"id":"/kr/buy-sell/');
  if (i < 0) return { status: null, postedAt: null };
  const seg = html.slice(i, i + 30_000);
  const created = /"createdAt":"([^"]{10,40})"/.exec(seg)?.[1];
  const t = created ? new Date(created) : null;
  return {
    status: productStatus(/"status":"(\w{1,20})"/.exec(seg)?.[1]),
    postedAt: t && !Number.isNaN(t.getTime()) ? t.toISOString() : null,
  };
}

/** "스텐 접이식 빨래 건조대 | 3,000원 | 당근 중고거래" → "스텐 접이식 빨래 건조대" */
function cleanTitle(raw: string): string | null {
  const parts = raw.split(/\s+\|\s+/);
  while (parts.length > 1 && /당근|중고거래|^[\d,]+\s*원$|^나눔/.test(parts[parts.length - 1])) parts.pop();
  const t = parts.join(" | ").replace(/\s*[-–·]\s*당근.*$/, "").trim();
  return t || null;
}

/** 당근 글 페이지에서 제목·사진·가격·동네·상태를 읽는다. 못 읽은 값은 null (관리자가 직접 고치면 된다) */
export function parseDaangnHtml(html: string): {
  title: string | null;
  imageUrl: string | null;
  price: number | null;
  place: string | null;
  status: MarketStatus | null;
  postedAt: string | null;
} {
  const titleTag = /<title>([^<]*)<\/title>/i.exec(html)?.[1];
  const rawTitle = metaContent(html, "og:title") ?? metaContent(html, "twitter:title") ?? (titleTag ? decode(titleTag) : null);
  const product = jsonLdProduct(html);
  const title = product?.name ?? (rawTitle ? cleanTitle(rawTitle) : null);
  const desc = metaContent(html, "og:description") ?? metaContent(html, "description");
  const image = metaContent(html, "og:image") ?? metaContent(html, "twitter:image");
  const imageUrl = image && /^https:\/\//.test(image) ? daangnThumb(image) : null;
  const price = product?.price ?? priceFrom(rawTitle) ?? priceFrom(desc);
  // 글을 올린 동네: 페이지 데이터에서 맨 처음 나오는 region (예: {"dbId":"429","name":"잠실4동",...})
  const region = /"region":\{"dbId":"?\d+"?,"name":"([^"]{1,20})"/.exec(html)?.[1] ?? null;
  const data = productData(html);
  // 예약중도 JSON-LD 에서는 OutOfStock 으로 나와서, 페이지 데이터의 상태를 먼저 쓴다
  const status = data.status ?? statusFrom(product?.availability ?? null);
  return { title, imageUrl, price, place: region, status, postedAt: data.postedAt };
}

/** 제목이 비었거나, 예전 방식으로 읽어서 제목에 "| 50,000원"이 붙었거나, 당근에 올린 날짜를 아직 모르는 글. 다시 읽어서 채운다 */
export function needsRefresh(p: Pick<MarketPost, "title"> & Partial<Pick<MarketPost, "postedAt">>): boolean {
  return !p.title || /\s\|\s*([\d,]+\s*원|나눔)/.test(p.title) || p.postedAt === null;
}

export type DaangnMeta = ReturnType<typeof parseDaangnHtml>;

/** 당근에서 읽은 값으로 고칠 내용 (못 읽은 값은 그대로 둔다) */
export function metaPatch(meta: DaangnMeta): MarketPostPatch {
  const patch: MarketPostPatch = { gone: false };
  if (meta.title) patch.title = meta.title;
  if (meta.imageUrl) patch.imageUrl = meta.imageUrl;
  if (meta.price !== null) patch.price = meta.price;
  if (meta.place) patch.place = meta.place;
  if (meta.status) patch.status = meta.status;
  if (meta.postedAt) patch.postedAt = meta.postedAt;
  return patch;
}

/** 목록 순서와 화면에 보이는 시각: 당근에 올린 시각, 모르면 단지 당근에 올린 시각 */
export const postedTime = (p: Pick<MarketPost, "postedAt" | "createdAt">) => p.postedAt ?? p.createdAt;

/** 서버에서 당근 글을 열어 정보를 읽는다. 실패하면 null */
export async function fetchDaangnMeta(url: string): Promise<DaangnMeta | null> {
  const r = await checkDaangn(url);
  return r === "gone" ? null : r;
}

/** 당근 글 확인. 글이 지워졌으면(404·410) "gone", 읽지 못했으면 null */
export async function checkDaangn(url: string): Promise<DaangnMeta | "gone" | null> {
  if (!extractDaangnUrl(url)) return null;
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; ourdanji-linkpreview)", "accept-language": "ko-KR,ko;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (res.status === 404 || res.status === 410) return "gone";
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 600_000);
    return parseDaangnHtml(html);
  } catch {
    return null;
  }
}

/** "17분 전", "5시간 전", "2일 전" */
export function timeAgo(iso: string, now = new Date()): string {
  const min = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "방금 전";
  if (min < 60) return `${min}분 전`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}일 전`;
  const mo = Math.floor(d / 30);
  return mo < 12 ? `${mo}달 전` : `${Math.floor(mo / 12)}년 전`;
}
