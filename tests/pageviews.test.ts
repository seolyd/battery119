import { describe, expect, it } from "vitest";
import { cleanVid, deviceOf, isBot, normalizePath, refHost, summarizeViews, type PageView } from "@/lib/pageviews";

describe("normalizePath", () => {
  it("쿼리·끝 슬래시 제거", () => {
    expect(normalizePath("/order/?a=1#x")).toBe("/order");
    expect(normalizePath("/")).toBe("/");
  });
  it("관리자·API 는 기록 안 함", () => {
    expect(normalizePath("/admin/orders")).toBeNull();
    expect(normalizePath("/api/pv")).toBeNull();
    expect(normalizePath("http://x.com/")).toBeNull();
    expect(normalizePath(3)).toBeNull();
  });
  it("번호·코드는 가린다", () => {
    expect(normalizePath("/s/abc123")).toBe("/s/[코드]");
    expect(normalizePath("/orders/7f3a")).toBe("/orders/[주문]");
    expect(normalizePath("/r/ABCD")).toBe("/r/[초대]");
    expect(normalizePath("/market/123e4567-e89b-12d3-a456-426614174000")).toBe("/market/[id]");
  });
});

describe("기타", () => {
  it("vid 형식", () => {
    expect(cleanVid("abcd1234")).toBe("abcd1234");
    expect(cleanVid("abc")).toBeNull();
    expect(cleanVid("abcd-1234")).toBeNull();
  });
  it("기기·로봇", () => {
    expect(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)", false)).toBe("mobile");
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0)", false)).toBe("pc");
    expect(deviceOf("iPhone", true)).toBe("app");
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("HeadlessChrome/120")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot("Mozilla/5.0 (iPhone) Safari")).toBe(false);
  });
  it("들어온 곳", () => {
    expect(refHost("https://www.daangn.com/kr/ad?x=1", "ourdanji.kr")).toBe("daangn.com");
    expect(refHost("https://ourdanji.kr/order", "ourdanji.kr")).toBeNull();
    expect(refHost("https://ourdanji.netlify.app/", "ourdanji.kr")).toBeNull();
    expect(refHost("", "ourdanji.kr")).toBeNull();
    expect(refHost("not a url", "ourdanji.kr")).toBeNull();
  });
});

describe("summarizeViews", () => {
  const v = (path: string, vid: string, at: string, extra: Partial<PageView> = {}): PageView => ({
    path,
    vid,
    ref: null,
    device: "mobile",
    member: false,
    createdAt: at,
    ...extra,
  });
  it("방문자·페이지뷰·시간대(서울)·순위", () => {
    const s = summarizeViews([
      v("/", "aaaaaaaa", "2026-12-14T00:10:00Z", { ref: "daangn.com" }), // 서울 9시
      v("/order", "aaaaaaaa", "2026-12-14T00:12:00Z", { member: true }),
      v("/", "bbbbbbbb", "2026-12-14T11:00:00Z", { device: "pc" }), // 서울 20시
    ]);
    expect(s.views).toBe(3);
    expect(s.visitors).toBe(2);
    expect(s.members).toBe(1);
    expect(s.perVisitor).toBe(1.5);
    expect(s.hourly[9]).toEqual({ hour: 9, views: 2, visitors: 1 });
    expect(s.hourly[20].views).toBe(1);
    expect(s.pages[0]).toEqual({ key: "/", views: 2, visitors: 2 });
    expect(s.refs.find((r) => r.key === "daangn.com")?.visitors).toBe(1);
    expect(s.devices.find((d) => d.key === "pc")?.visitors).toBe(1);
  });
  it("빈 기록", () => {
    const s = summarizeViews([]);
    expect(s.views).toBe(0);
    expect(s.perVisitor).toBe(0);
  });
});
