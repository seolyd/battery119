import { describe, expect, it } from "vitest";
import seed from "@/data/models.json";
import { decryptDoorCode, encryptDoorCode } from "@/lib/crypto";
import { createMemoryStore } from "@/lib/store/memory";
import { UnitFullError, UnitTakenError } from "@/lib/store/types";
import { findAccount } from "@/lib/accounts";

describe("공동현관 비밀번호 암호화", () => {
  it("암호화한 값을 다시 풀 수 있고, 평문이 남지 않는다", () => {
    const enc = encryptDoorCode("1234#");
    expect(enc).not.toContain("1234");
    expect(decryptDoorCode(enc)).toBe("1234#");
  });
  it("같은 값도 매번 다르게 암호화한다", () => {
    expect(encryptDoorCode("1234#")).not.toBe(encryptDoorCode("1234#"));
  });
  it("변조된 값은 풀리지 않는다", () => {
    const [v, iv, tag, data] = encryptDoorCode("1234#").split(".");
    const bad = [v, iv, tag, Buffer.from("xxxx").toString("base64") + data.slice(8)].join(".");
    expect(() => decryptDoorCode(bad)).toThrow();
  });
});

describe("초기 모델 데이터", () => {
  it("무선·로봇 두 종류만 있고 판매가 = 원가 + 20,000원", () => {
    const models = seed as { category: string; partnerCost: number; price: number; options: { partnerCost: number; price: number }[] }[];
    expect(new Set(models.map((m) => m.category))).toEqual(new Set(["cordless", "robot"]));
    for (const m of models) {
      expect(m.price - m.partnerCost).toBe(20000);
      for (const o of m.options) expect(o.price - o.partnerCost).toBe(20000);
    }
  });
});

describe("메모리 저장소", () => {
  it("주문번호를 날마다 01부터 매기고 고객별로 주문을 찾는다", async () => {
    const s = createMemoryStore();
    const c = await s.createCustomer({ dong: "215", ho: "1203", pinHash: "x" });
    const base = {
      customerId: c.id,
      category: "robot" as const,
      brand: "로보락",
      modelId: null,
      modelName: "S7",
      optionLabel: null,
      symptoms: ["사용 시간이 짧아요"],
      usageAge: null,
      memo: null,
      price: 90000,
      partnerCost: 60000,
      status: "PAYMENT_PENDING" as const,
      dong: "215",
      ho: "1203",
      phone: "010-1234-5678",
      packagingAgreedAt: new Date().toISOString(),
      items: [],
      deliveryFee: 0,
    };
    const a = await s.createOrder(base);
    const b = await s.createOrder(base);
    expect(a.orderNo).toMatch(/^PR-\d{6}-01$/);
    expect(b.orderNo).toMatch(/-02$/);
    expect((await s.listOrdersByCustomer(c.id)).length).toBe(2);
    expect((await s.listOrdersByCustomer("c2")).length).toBe(0);
  });
});

describe("세대 계정", () => {
  it("한 세대에 번호가 다른 가족 3명까지 가입할 수 있다", async () => {
    const s = createMemoryStore();
    await s.createCustomer({ dong: "215", ho: "1203", pinHash: "x", phone: "010-1111-2222" });
    // 같은 세대·같은 번호는 안 된다 (하이픈 유무와 상관없이)
    await expect(s.createCustomer({ dong: "215", ho: "1203", pinHash: "y", phone: "01011112222" })).rejects.toThrow(UnitTakenError);
    // 같은 세대의 다른 가족은 3명까지
    await s.createCustomer({ dong: "215", ho: "1203", pinHash: "y", phone: "010-3333-4444" });
    await s.createCustomer({ dong: "215", ho: "1203", pinHash: "z", phone: "010-5555-6666" });
    await expect(s.createCustomer({ dong: "215", ho: "1203", pinHash: "w", phone: "010-7777-8888" })).rejects.toThrow(UnitFullError);
    const unit = await s.listCustomersByUnit("215", "1203");
    expect(unit.map((c) => c.pinHash)).toEqual(["x", "y", "z"]);
    expect((await findAccount(s, "215", "1203", "010 3333 4444"))?.pinHash).toBe("y");
    expect(await findAccount(s, "215", "1203", "010-9999-0000")).toBeNull();
    expect(await s.listCustomersByUnit("215", "1204")).toEqual([]);
    // 가족과 같은 번호로 바꿀 수 없다
    await expect(s.updateCustomer(unit[1].id, { phone: "010-1111-2222" })).rejects.toThrow(UnitTakenError);
  });
  it("접속지별 로그인 실패를 시간 기준으로 센다", async () => {
    const s = createMemoryStore();
    const before = new Date(Date.now() - 1000).toISOString();
    await s.recordLoginFailure("1.1.1.1");
    await s.recordLoginFailure("1.1.1.1");
    await s.recordLoginFailure("2.2.2.2");
    expect(await s.countLoginFailures("1.1.1.1", before)).toBe(2);
    expect(await s.countLoginFailures("1.1.1.1", new Date(Date.now() + 1000).toISOString())).toBe(0);
  });
});
