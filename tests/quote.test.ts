import { describe, expect, it } from "vitest";
import { QUOTE_BIG, QUOTE_SMALL, quoteCategory } from "@/lib/quote";
import { createMemoryStore } from "@/lib/store/memory";

describe("견적 항목", () => {
  it("큰 칸 2개, 작은 칸 12개", () => {
    expect(QUOTE_BIG.map((c) => c.key)).toEqual(["인테리어 신규", "인테리어 수리"]);
    expect(QUOTE_SMALL).toHaveLength(12);
    expect(quoteCategory("도배")?.key).toBe("도배");
    expect(quoteCategory("없는 항목")).toBeNull();
  });
});

describe("메모리 저장소 견적 문의", () => {
  it("남기고, 업체 견적을 붙이고, 고객별로 찾는다", async () => {
    const s = createMemoryStore();
    const q = await s.createQuote({ customerId: "c1", dong: "215", ho: "1203", phone: null, category: "도배", body: "거실 도배", wish: null, shareContact: false });
    expect(q.status).toBe("open");
    await s.createQuote({ customerId: "c2", dong: "201", ho: "101", phone: null, category: "샷시", body: "샷시", wish: null, shareContact: false });
    const up = await s.updateQuote(q.id, { status: "answered", replies: [{ vendor: "상가 인테리어", price: "85만 원", note: "", at: new Date().toISOString() }] });
    expect(up.replies).toHaveLength(1);
    expect((await s.listQuotes({ customerId: "c1" })).map((x) => x.id)).toEqual([q.id]);
    expect(await s.listQuotes({ statuses: ["open"] })).toHaveLength(1);
  });
});
