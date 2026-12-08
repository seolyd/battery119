import { describe, expect, it } from "vitest";
import { createMemoryStore } from "@/lib/store/memory";
import { MAX_ACCOUNTS_PER_UNIT } from "@/lib/store/types";

describe("계정 삭제 (비밀번호 분실)", () => {
  it("삭제한 계정은 로그인 대상에서 빠지고, 같은 번호로 다시 가입할 수 있다", async () => {
    const store = createMemoryStore();
    const a = await store.createCustomer({ dong: "101", ho: "1001", pinHash: "x", phone: "010-1111-2222" });
    await expect(store.createCustomer({ dong: "101", ho: "1001", pinHash: "y", phone: "01011112222" })).rejects.toThrow();

    await store.releaseCustomer(a.id);
    expect(await store.getCustomer(a.id)).toBeNull();
    expect(await store.listCustomersByUnit("101", "1001")).toEqual([]);

    const b = await store.createCustomer({ dong: "101", ho: "1001", pinHash: "y", phone: "01011112222" });
    expect(b.id).not.toBe(a.id);
  });

  it("삭제한 계정은 세대 3명 제한에 들어가지 않는다", async () => {
    const store = createMemoryStore();
    const ids: string[] = [];
    for (let i = 0; i < MAX_ACCOUNTS_PER_UNIT; i++) ids.push((await store.createCustomer({ dong: "102", ho: "202", pinHash: "x", phone: `0101234000${i}` })).id);
    await expect(store.createCustomer({ dong: "102", ho: "202", pinHash: "x", phone: "01099998888" })).rejects.toThrow();
    await store.releaseCustomer(ids[0]);
    await expect(store.createCustomer({ dong: "102", ho: "202", pinHash: "x", phone: "01099998888" })).resolves.toBeTruthy();
  });
});
