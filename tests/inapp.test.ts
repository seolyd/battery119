import { describe, expect, it } from "vitest";
import { chromeIntentUrl, inAppName, isInAppBrowser } from "@/lib/inapp";
import { cleanSource, summarize } from "@/lib/traffic";

describe("앱 안 브라우저", () => {
  it("당근·카카오톡 안 브라우저를 알아본다", () => {
    const daangn = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 TowneersApp/24.40.0";
    expect(isInAppBrowser(daangn)).toBe(true);
    expect(inAppName(daangn)).toBe("당근");
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36;KAKAOTALK 2410")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
  it("Chrome 으로 여는 주소", () => {
    expect(chromeIntentUrl("https://ourdanji.kr/install?from=daangn")).toBe("intent://ourdanji.kr/install?from=daangn#Intent;scheme=https;package=com.android.chrome;end");
  });
});

describe("유입 경로", () => {
  it("출처 이름은 영문 소문자·숫자·-·_ 만", () => {
    expect(cleanSource("Daangn")).toBe("daangn");
    expect(cleanSource("poster-1")).toBe("poster-1");
    expect(cleanSource("<script>")).toBeNull();
    expect(cleanSource("")).toBeNull();
    expect(cleanSource(3)).toBeNull();
  });
  it("출처별로 센다", () => {
    const t = "2026-12-10T00:00:00Z";
    const r = summarize([
      { source: "daangn", kind: "visit", createdAt: t },
      { source: "daangn", kind: "visit", createdAt: t },
      { source: "daangn", kind: "signup", createdAt: t },
      { source: "poster", kind: "visit", createdAt: t },
    ]);
    expect(r[0]).toEqual({ source: "daangn", counts: { visit: 2, signup: 1, order: 0, quote: 0 } });
    expect(r[1].source).toBe("poster");
  });
});
