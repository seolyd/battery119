import { describe, expect, it } from "vitest";
import type { Customer } from "@/lib/domain";
import { groupByDong, matchMember, memberStats } from "@/lib/members";

const c = (id: string, dong: string, ho: string, createdAt: string, over: Partial<Customer> = {}): Customer => ({
  id,
  name: null,
  phone: "010-0000-0000",
  dong,
  ho,
  pinHash: "x",
  failedCount: 0,
  lockedUntil: null,
  doorCodeEnc: null,
  kakaoLinkedAt: null,
  createdAt,
  ...over,
});

const list = [
  c("a", "215", "1203", "2026-12-01T00:00:00Z"),
  c("b", "215", "1203", "2026-11-01T00:00:00Z", { phone: "010-5555-6666", name: "김영희" }),
  c("c", "101", "502", "2026-12-11T20:00:00Z"),
  c("d", "215", "301", "2026-12-10T00:00:00Z"),
  c("e", "1004", "101", "2026-10-01T00:00:00Z"),
];

describe("회원 묶기", () => {
  it("동 숫자순 → 호 숫자순, 같은 집은 먼저 가입한 순", () => {
    const g = groupByDong(list);
    expect(g.map((x) => x.dong)).toEqual(["101", "215", "1004"]);
    const d215 = g[1];
    expect(d215.households.map((h) => h.ho)).toEqual(["301", "1203"]);
    expect(d215.households[1].members.map((m) => m.id)).toEqual(["b", "a"]);
    expect(d215.members).toBe(3);
  });

  it("전체·세대·신규를 센다 (오늘은 서울 날짜 기준)", () => {
    const s = memberStats(list, new Date("2026-12-12T03:00:00Z"));
    expect(s).toMatchObject({ total: 5, households: 4, today: 1, week: 2, month: 3 });
  });

  it("이름·번호 뒷자리·호수로 찾는다", () => {
    expect(list.filter((x) => matchMember(x, "6666")).map((x) => x.id)).toEqual(["b"]);
    expect(list.filter((x) => matchMember(x, "김영")).map((x) => x.id)).toEqual(["b"]);
    expect(list.filter((x) => matchMember(x, "1203")).map((x) => x.id)).toEqual(["a", "b"]);
    expect(list.filter((x) => matchMember(x, "")).length).toBe(5);
  });
});
