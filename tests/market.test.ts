import { describe, expect, it } from "vitest";
import { extractDaangnUrl, parseDaangnHtml, timeAgo } from "@/lib/market";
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
  it("og 태그에서 제목·사진·가격·동네를 읽는다", () => {
    const html = `<html><head>
      <meta property="og:title" content="스텐 접이식 빨래 건조대 | 당근 중고거래">
      <meta property="og:description" content="잠실4동 · 3,000원 · 깨끗하게 썼어요">
      <meta property="og:image" content="https://img.example.com/a.jpg?q=1&amp;s=2">
    </head></html>`;
    expect(parseDaangnHtml(html)).toEqual({
      title: "스텐 접이식 빨래 건조대",
      imageUrl: "https://img.example.com/a.jpg?q=1&s=2",
      price: 3000,
      place: "잠실4동",
    });
  });
  it("JSON-LD 가격을 먼저 쓰고, 나눔은 0원", () => {
    expect(parseDaangnHtml(`<script type="application/ld+json">{"offers":{"price":"15000"}}</script>`).price).toBe(15000);
    expect(parseDaangnHtml(`<meta name="description" content="풍납동 나눔해요">`).price).toBe(0);
  });
  it("정보가 없으면 null", () => {
    expect(parseDaangnHtml("<html></html>")).toEqual({ title: null, imageUrl: null, price: null, place: null });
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
