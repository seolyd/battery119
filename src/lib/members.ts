// 관리자 회원 관리: 동 → 호 → 회원(한 집 최대 3명, 번호로 구분) 순으로 묶고, 신규 가입을 센다.
import type { Customer } from "@/lib/domain";

export interface Household {
  dong: string;
  ho: string;
  members: Customer[];
}

export interface DongGroup {
  dong: string;
  households: Household[];
  members: number;
}

const num = (s: string) => Number(s) || 0;

/** 동 숫자순 → 호 숫자순, 한 집 안에서는 먼저 가입한 순 */
export function groupByDong(customers: Customer[]): DongGroup[] {
  const units = new Map<string, Household>();
  for (const c of customers) {
    const k = `${c.dong}-${c.ho}`;
    const h = units.get(k) ?? { dong: c.dong, ho: c.ho, members: [] };
    h.members.push(c);
    units.set(k, h);
  }
  const dongs = new Map<string, DongGroup>();
  for (const h of units.values()) {
    h.members.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const g = dongs.get(h.dong) ?? { dong: h.dong, households: [], members: 0 };
    g.households.push(h);
    g.members += h.members.length;
    dongs.set(h.dong, g);
  }
  const out = [...dongs.values()].sort((a, b) => num(a.dong) - num(b.dong));
  for (const g of out) g.households.sort((a, b) => num(a.ho) - num(b.ho));
  return out;
}

/** 서울 날짜 기준 오늘 0시부터 / 최근 n일 */
export function since(days: number, now: Date = new Date()): string {
  if (days <= 1) {
    const today = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
    return new Date(`${today}T00:00:00+09:00`).toISOString();
  }
  return new Date(now.getTime() - days * 86400_000).toISOString();
}

export function memberStats(customers: Customer[], now: Date = new Date()) {
  const count = (iso: string) => customers.filter((c) => c.createdAt >= iso).length;
  return {
    total: customers.length,
    households: new Set(customers.map((c) => `${c.dong}-${c.ho}`)).size,
    today: count(since(1, now)),
    week: count(since(7, now)),
    month: count(since(30, now)),
  };
}

/** 이름·번호(뒷자리 포함)·동·호수로 찾기 */
export function matchMember(c: Customer, q: string): boolean {
  const s = q.trim();
  if (!s) return true;
  const digits = s.replace(/\D/g, "");
  if (c.name && c.name.includes(s)) return true;
  if (digits) {
    if ((c.phone ?? "").replace(/\D/g, "").includes(digits)) return true;
    if (`${c.dong}${c.ho}`.includes(digits) || c.ho === digits || c.dong === digits) return true;
  }
  return false;
}
