import { describe, expect, it } from "vitest";
import { createMemoryStore } from "@/lib/store/memory";
import { withCache } from "@/lib/store/cached";

describe("withCache", () => {
  it("모델 목록은 기억해 두고, 가격을 바꾸면 바로 새로 읽는다", async () => {
    const base = createMemoryStore();
    let calls = 0;
    const counting = { ...base, listModels: (o?: { activeOnly?: boolean }) => (calls++, base.listModels(o)) };
    const store = withCache(counting);

    const a = await store.listModels({ activeOnly: true });
    await store.listModels({ activeOnly: true });
    expect(calls).toBe(1);

    const m = a[0];
    await store.updateModel(m.id, { price: m.price + 1000 });
    const b = await store.listModels({ activeOnly: true });
    expect(calls).toBe(2);
    expect(b.find((x) => x.id === m.id)?.price).toBe(m.price + 1000);
    expect((await store.getModel(m.id))?.price).toBe(m.price + 1000);
  });

  it("TTL이 지나면 다시 읽는다", async () => {
    const base = createMemoryStore();
    let calls = 0;
    const store = withCache({ ...base, listClosedDates: () => (calls++, base.listClosedDates()) }, 0, 0);
    await store.listClosedDates();
    await store.listClosedDates();
    expect(calls).toBe(2);
  });
});

describe("단지 당근 목록 기억", () => {
  it("30분 기억하고, 올리거나 고치면 바로 새로 읽는다", async () => {
    const { withCache } = await import("@/lib/store/cached");
    const { createMemoryStore } = await import("@/lib/store/memory");
    const base = createMemoryStore();
    let reads = 0;
    const counting = { ...base, listMarketPosts: (o?: { visibleOnly?: boolean }) => (reads++, base.listMarketPosts(o)) };
    const store = withCache(counting);
    await store.listMarketPosts({ visibleOnly: true });
    await store.listMarketPosts({ visibleOnly: true });
    expect(reads).toBe(1);
    const p = await store.createMarketPost({ url: "https://www.daangn.com/articles/9", title: "새 글" });
    expect((await store.listMarketPosts({ visibleOnly: true }))[0].id).toBe(p.id);
    expect(reads).toBe(2);
    await store.updateMarketPost(p.id, { hidden: true });
    expect((await store.listMarketPosts({ visibleOnly: true })).some((x) => x.id === p.id)).toBe(false);
    expect(reads).toBe(3);
  });
});
