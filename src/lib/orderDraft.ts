// 가입 전에 고른 신청 내용을 잠깐 보관했다가, 가입하고 돌아오면 이어서 채운다 (이 브라우저 탭에서만)
const KEY = "ourdanji-order-draft";
const MAX_AGE = 3600_000;

export type DraftType = "battery" | "knife";

export function saveDraft(type: DraftType, data: Record<string, unknown>): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ type, at: Date.now(), data }));
  } catch {}
}

/** 한 번 꺼내면 지운다. 다른 종류이거나 1시간이 지났으면 null */
export function takeDraft<T>(type: DraftType): T | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as { type: string; at: number; data: T };
    if (d.type !== type) return null;
    sessionStorage.removeItem(KEY);
    return Date.now() - d.at < MAX_AGE ? d.data : null;
  } catch {
    return null;
  }
}
