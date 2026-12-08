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
  createdAt: string;
}

export type NewMarketPost = Pick<MarketPost, "url"> & Partial<Pick<MarketPost, "title" | "price" | "place" | "imageUrl" | "status" | "hidden">>;
export type MarketPostPatch = Partial<Pick<MarketPost, "title" | "price" | "place" | "imageUrl" | "status" | "hidden">>;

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
} {
  const titleTag = /<title>([^<]*)<\/title>/i.exec(html)?.[1];
  const rawTitle = metaContent(html, "og:title") ?? metaContent(html, "twitter:title") ?? (titleTag ? decode(titleTag) : null);
  const product = jsonLdProduct(html);
  const title = product?.name ?? (rawTitle ? cleanTitle(rawTitle) : null);
  const desc = metaContent(html, "og:description") ?? metaContent(html, "description");
  const image = metaContent(html, "og:image") ?? metaContent(html, "twitter:image");
  const imageUrl = image && /^https:\/\//.test(image) ? image : null;
  const price = product?.price ?? priceFrom(rawTitle) ?? priceFrom(desc);
  // 글을 올린 동네: 페이지 데이터에서 맨 처음 나오는 region (예: {"dbId":"429","name":"잠실4동",...})
  const region = /"region":\{"dbId":"?\d+"?,"name":"([^"]{1,20})"/.exec(html)?.[1] ?? null;
  return { title, imageUrl, price, place: region, status: statusFrom(product?.availability ?? null) };
}

/** 서버에서 당근 글을 열어 정보를 읽는다. 실패하면 null */
export async function fetchDaangnMeta(url: string): Promise<ReturnType<typeof parseDaangnHtml> | null> {
  if (!extractDaangnUrl(url)) return null;
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; ourdanji-linkpreview)", "accept-language": "ko-KR,ko;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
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
