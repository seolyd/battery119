import type { Store } from "./types";

// 서버(미국)와 DB 사이가 멀어서 DB에 한 번 다녀오는 데 0.5초쯤 걸린다.
// 거의 바뀌지 않는 정보(모델·가격표, 휴무일, 협력업체)는 서버가 잠깐 기억해 두고 다시 쓰게 한다.
// 관리자가 가격을 바꾸면 이 서버의 기억은 바로 지우고, 다른 서버도 기억 시간이 지나면 새 값을 읽는다.
// 배터리 모델·가격표와 협력업체는 거의 바뀌지 않아서 10분, 휴무일은 1분 기억한다.
// (칼갈이 품목·가격은 DB가 아니라 코드에 있어서 DB에 가지 않는다)
const TTL_MS = 60_000;
const LONG_TTL_MS = 10 * 60_000;

export function withCache(store: Store, ttlMs = TTL_MS, longTtlMs = LONG_TTL_MS): Store {
  const memo = new Map<string, { at: number; value: Promise<unknown> }>();

  function cached<T>(key: string, load: () => Promise<T>, ttl = longTtlMs): Promise<T> {
    const hit = memo.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.value as Promise<T>;
    const value = load();
    memo.set(key, { at: Date.now(), value });
    value.catch(() => memo.delete(key)); // 실패한 결과는 기억하지 않는다
    return value;
  }
  const forget = (prefix: string) => {
    for (const k of memo.keys()) if (k.startsWith(prefix)) memo.delete(k);
  };

  return {
    ...store,
    listModels: (opts) => cached(`models:${opts?.activeOnly ? "active" : "all"}`, () => store.listModels(opts)),
    getModel: async (id) => (await cached("models:all", () => store.listModels())).find((m) => m.id === id) ?? null,
    updateModel: async (id, patch) => {
      try {
        return await store.updateModel(id, patch);
      } finally {
        forget("models:");
      }
    },
    listPartners: () => cached("partners", () => store.listPartners()),
    listClosedDates: () => cached("closed", () => store.listClosedDates(), ttlMs),
  };
}
