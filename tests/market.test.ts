import { describe, expect, it } from "vitest";
import { daangnThumb, extractDaangnUrl, needsRefresh, parseDaangnHtml, timeAgo } from "@/lib/market";
import { createMemoryStore } from "@/lib/store/memory";

describe("extractDaangnUrl", () => {
  it("공유 문구째로 붙여 넣어도 글 주소만 뽑는다", () => {
    expect(extractDaangnUrl("당근에서 이 글을 확인해보세요!\nhttps://www.daangn.com/articles/1307633587?share=true")).toBe(
      "https://www.daangn.com/articles/1307633587",
    );
  });
  it("당근이 아닌 주소는 거른다", () => {
    expect(extractDaangnUrl("https://evil.example.com/daangn.com/articles/1")).toBeNull();
    expect(extractDaangnUrl("https://daangn.com.evil.example/articles/1")).toBeNull();
    expect(extractDaangnUrl("그냥 글")).toBeNull();
  });
  it("http 도 https 로 바꾼다", () => {
    expect(extractDaangnUrl("http://daangn.com/kr/buy-sell/abc-123/")).toBe("https://daangn.com/kr/buy-sell/abc-123/");
  });
});

describe("parseDaangnHtml", () => {
  // 실제 당근 글 페이지(2026-12)에서 필요한 부분만 옮겼다
  const page = `<html><head>
    <meta property="og:title" content="스텐 접이식 빨래 건조대 | 3,000원 | 당근 중고거래"/>
    <meta property="og:description" content="스테인리스 소재의 접이식 빨래 건조대예요. 공간 활용도가 높고 보관이 간편한 디자인이에요."/>
    <meta property="og:image" content="https://img.kr.gcp-karroter.net/origin/article/202612/a.webp?f=webp&amp;q=95&amp;s=1200x630"/>
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"스텐 접이식 빨래 건조대","offers":{"@type":"Offer","price":"3000.0","priceCurrency":"KRW","availability":"https://schema.org/InStock"}}</script>
    </head><body><script>{"article":{"region":{"dbId":"429","name":"잠실4동","name1":"서울특별시"}},"near":[{"region":{"name":"가락1동"}}]}</script></body></html>`;

  it("제목·사진·가격·동네·상태를 읽는다", () => {
    expect(parseDaangnHtml(page)).toEqual({
      title: "스텐 접이식 빨래 건조대",
      imageUrl: "https://img.kr.gcp-karroter.net/origin/article/202612/a.webp?q=82&s=300x300&t=crop&service=webapp&f=webp",
      price: 3000,
      place: "잠실4동",
      status: "selling",
      postedAt: null,
    });
  });
  it("상품 정보가 없으면 og:title 에서 가격·당근 꼬리를 뗀다", () => {
    const r = parseDaangnHtml(`<meta property="og:title" content="시디즈 아이블 서울대 의자 | 50,000원 | 당근 중고거래">`);
    expect(r.title).toBe("시디즈 아이블 서울대 의자");
    expect(r.price).toBe(50000);
    expect(r.place).toBeNull();
  });
  it("거래 완료·예약 상태", () => {
    const ld = (a: string) => `<script type="application/ld+json">{"@type":"Product","name":"x","offers":{"price":"1","availability":"https://schema.org/${a}"}}</script>`;
    expect(parseDaangnHtml(ld("SoldOut")).status).toBe("done");
    expect(parseDaangnHtml(ld("LimitedAvailability")).status).toBe("reserved");
  });
  it("페이지 데이터의 상태(예약중)와 당근에 올린 시각을 읽는다", () => {
    // 예약중인데 JSON-LD 는 OutOfStock 으로 나온다 (실제 당근 페이지)
    const html = `<script type="application/ld+json">{"@type":"Product","name":"x","offers":{"price":"3000.0","availability":"https://schema.org/OutOfStock"}}</script>
      <script>{"product":{"id":"/kr/buy-sell/x-kjx1275bews6/","dbId":"1307633587","title":"x","content":"\\"status\\":\\"Closed\\"","price":"3000.0","status":"Reserved","createdAt":"2026-12-08T21:04:23.747+09:00","boostedAt":"2026-12-08T21:04:23.738+09:00"},"others":[{"status":"Ongoing","createdAt":"2026-07-13T09:52:02.502+09:00"}]}</script>`;
    const r = parseDaangnHtml(html);
    expect(r.status).toBe("reserved");
    expect(r.postedAt).toBe("2026-12-08T12:04:23.747Z");
    expect(parseDaangnHtml(html.replace('"Reserved"', '"Ongoing"')).status).toBe("selling");
    expect(parseDaangnHtml(html.replace('"Reserved"', '"Closed"')).status).toBe("done");
  });
  it("정보가 없으면 null", () => {
    expect(parseDaangnHtml("<html></html>")).toEqual({ title: null, imageUrl: null, price: null, place: null, status: null, postedAt: null });
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-08T12:00:00Z");
  it("당근처럼 표시한다", () => {
    expect(timeAgo("2026-12-08T11:43:00Z", now)).toBe("17분 전");
    expect(timeAgo("2026-12-08T07:00:00Z", now)).toBe("5시간 전");
    expect(timeAgo("2026-12-06T12:00:00Z", now)).toBe("2일 전");
  });
});

describe("메모리 저장소 단지 당근", () => {
  it("올리고, 숨기고, 지운다", async () => {
    const store = createMemoryStore();
    const before = (await store.listMarketPosts()).length;
    const p = await store.createMarketPost({ url: "https://www.daangn.com/articles/1", title: "의자" });
    expect((await store.listMarketPosts())[0].id).toBe(p.id);
    await store.updateMarketPost(p.id, { hidden: true, status: "done" });
    expect((await store.listMarketPosts({ visibleOnly: true })).some((x) => x.id === p.id)).toBe(false);
    await store.deleteMarketPost(p.id);
    expect((await store.listMarketPosts()).length).toBe(before);
  });
});

describe("daangnThumb", () => {
  it("당근 사진은 목록용 정사각형 주소로 바꾼다", () => {
    expect(daangnThumb("https://img.kr.gcp-karroter.net/origin/article/202611/x.webp?f=webp&q=95&s=1200x630&service=webapp&t=cover")).toBe(
      "https://img.kr.gcp-karroter.net/origin/article/202611/x.webp?q=82&s=300x300&t=crop&service=webapp&f=webp",
    );
  });
  it("다른 사진은 그대로 둔다", () => {
    expect(daangnThumb("https://example.com/a.jpg?s=1")).toBe("https://example.com/a.jpg?s=1");
    expect(daangnThumb(null)).toBeNull();
  });
});

describe("needsRefresh", () => {
  it("비었거나 제목에 가격이 붙은 글만 다시 읽는다", () => {
    expect(needsRefresh({ title: "" })).toBe(true);
    expect(needsRefresh({ title: "시디즈 아이블 서울대 의자 | 50,000원" })).toBe(true);
    expect(needsRefresh({ title: "시디즈 아이블 서울대 의자" })).toBe(false);
    expect(needsRefresh({ title: "시디즈 아이블 서울대 의자", postedAt: "2026-12-08T12:04:23.747Z" })).toBe(false);
  });
  it("당근에 올린 날짜를 모르면 다시 읽는다", () => {
    expect(needsRefresh({ title: "시디즈 아이블 서울대 의자", postedAt: null })).toBe(true);
  });
});
