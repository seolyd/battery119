import { formatWon } from "@/lib/domain";
import { daangnThumb, MARKET_STATUS_LABEL, timeAgo, type MarketStatus } from "@/lib/market";
import { getStore } from "@/lib/store";
import { addMarketPost, deleteMarketPost, refreshMarketPost, updateMarketPost } from "./actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  link: "당근 링크를 찾지 못했어요. 당근 앱에서 [공유 → 링크 복사]한 내용을 그대로 붙여 넣어 주세요.",
  fetch: "당근에서 정보를 읽지 못했어요. 제목·가격·동네를 직접 적고 저장해 주세요.",
  confirm: "삭제하려면 '삭제 확인'에 체크해 주세요.",
};

export default async function AdminMarket({ searchParams }: { searchParams: Promise<{ error?: string; added?: string }> }) {
  const sp = await searchParams;
  const store = getStore();
  const posts = await store.listMarketPosts();
  const ids = [...new Set(posts.map((p) => p.customerId).filter((x): x is string => !!x))];
  const who = new Map((ids.length ? await store.listCustomers(ids) : []).map((c) => [c.id, `${c.dong}동 ${c.ho}호`]));

  return (
    <>
      <h1 className="h2">단지 당근</h1>
      <p className="small muted">
        주민이 직접 올린 글과 관리자가 올린 글이 주민 화면의 [단지 당근]에 최근 올린 순으로 보여요. 단지 글이 아니거나 광고·중복 글이면 숨기거나 삭제해 주세요.
      </p>
      {sp.error && ERRORS[sp.error] && (
        <div className="alert err">
          <b>{ERRORS[sp.error]}</b>
        </div>
      )}
      {sp.added === "1" && (
        <div className="alert ok">
          <b>올렸어요.</b> 제목·가격이 맞는지 확인해 주세요.
        </div>
      )}
      {sp.added === "manual" && (
        <div className="alert">
          <b>올렸지만 당근에서 정보를 읽지 못했어요.</b> 아래에서 제목·가격·동네를 직접 적어 주세요.
        </div>
      )}

      <form action={addMarketPost} className="ocard" style={{ gap: 10 }}>
        <label className="field">
          당근 링크 붙여 넣기
          <textarea name="link" required placeholder={"당근에서 이 글을 확인해보세요!\nhttps://www.daangn.com/articles/..."} />
        </label>
        <button className="btn">올리기</button>
      </form>

      <div className="label">올린 글 {posts.length}개</div>
      <div className="olist">
        {posts.map((p) => (
          <div key={p.id} className="ocard" style={{ gap: 10 }}>
            <div className="mk-admin-top">
              {p.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={daangnThumb(p.imageUrl)!} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span className="mk-noimg" aria-hidden="true">🥕</span>
              )}
              <div style={{ minWidth: 0 }}>
                <b style={{ display: "block" }}>{p.title || "(제목 없음)"}</b>
                <span className="small muted">
                  {MARKET_STATUS_LABEL[p.status]} · {p.price === null ? "가격 미정" : p.price === 0 ? "나눔" : formatWon(p.price)} · {timeAgo(p.createdAt)}
                  {p.hidden && " · 숨김"}
                  {" · "}
                  {p.customerId ? `올린 사람 ${who.get(p.customerId) ?? "(삭제된 계정)"}` : "관리자가 올림"}
                </span>
                <a className="small" href={p.url} target="_blank" rel="noopener noreferrer" style={{ display: "block", wordBreak: "break-all" }}>
                  {p.url}
                </a>
              </div>
            </div>

            <form action={updateMarketPost.bind(null, p.id)} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <label className="field">
                제목
                <input name="title" defaultValue={p.title} maxLength={120} />
              </label>
              <div className="row" style={{ gap: 8 }}>
                <label className="field" style={{ flex: 1 }}>
                  가격 (나눔은 0)
                  <input name="price" defaultValue={p.price ?? ""} inputMode="numeric" />
                </label>
                <label className="field" style={{ flex: 1 }}>
                  동네
                  <input name="place" defaultValue={p.place ?? ""} placeholder="잠실동" maxLength={30} />
                </label>
              </div>
              <label className="field">
                사진 주소 (https://...)
                <input name="imageUrl" defaultValue={p.imageUrl ?? ""} />
              </label>
              <div className="row" style={{ gap: 8, alignItems: "center" }}>
                <select name="status" defaultValue={p.status} aria-label="상태" style={{ flex: 1 }}>
                  {(Object.keys(MARKET_STATUS_LABEL) as MarketStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {MARKET_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
                <label className="check">
                  <input type="checkbox" name="hidden" defaultChecked={p.hidden} /> 숨기기
                </label>
                <button className="btn sm">저장</button>
              </div>
            </form>

            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <form action={refreshMarketPost.bind(null, p.id, p.url)}>
                <button className="btn sm ghost">당근에서 정보 불러오기</button>
              </form>
              <form action={deleteMarketPost.bind(null, p.id)} className="row" style={{ gap: 6, alignItems: "center" }}>
                <label className="check small">
                  <input type="checkbox" name="confirm" /> 삭제 확인
                </label>
                <button className="btn sm ghost" style={{ color: "var(--danger)" }}>
                  삭제
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
