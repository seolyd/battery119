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
