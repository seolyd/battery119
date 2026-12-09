import { formatWon } from "@/lib/domain";
import { daangnThumb, MARKET_STATUS_LABEL, postedTime, timeAgo, type MarketPost, type MarketStatus } from "@/lib/market";
import { getStore } from "@/lib/store";
import { addMarketPost, checkMarketPosts, deleteClosedMarketPosts, deleteMarketPost, refreshMarketPost, updateMarketPost } from "./actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  link: "당근 링크를 찾지 못했어요. 당근 앱에서 [공유 → 링크 복사]한 내용을 그대로 붙여 넣어 주세요.",
  fetch: "당근에서 정보를 읽지 못했어요. 제목·가격·동네를 직접 적고 저장해 주세요.",
  confirm: "삭제하려면 '삭제 확인'에 체크해 주세요.",
};

/** "12월 8일 21:04" (한국 시각) */
const kst = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(
    new Date(iso),
  );

const statusText = (p: MarketPost) => (p.gone ? "당근에서 삭제됨" : MARKET_STATUS_LABEL[p.status]);

type SP = { error?: string; added?: string; checked?: string; left?: string; gone?: string; fail?: string; removed?: string };

export default async function AdminMarket({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const store = getStore();
  const posts = (await store.listMarketPosts()).sort((a, b) => Date.parse(postedTime(b)) - Date.parse(postedTime(a)));
  const count = (f: (p: MarketPost) => boolean) => posts.filter(f).length;
  const closed = count((p) => p.gone || p.status === "done");
  const lastChecked = posts.reduce<string | null>((m, p) => (p.checkedAt && (!m || p.checkedAt > m) ? p.checkedAt : m), null);
  const left = Number(sp.left ?? 0);
  const ids = [...new Set(posts.map((p) => p.customerId).filter((x): x is string => !!x))];
  const who = new Map((ids.length ? await store.listCustomers(ids) : []).map((c) => [c.id, `${c.dong}동 ${c.ho}호`]));

  return (
    <>
      <h1 className="h2">단지 당근</h1>
      <p className="small muted">
        주민이 직접 올린 글과 관리자가 올린 글이 주민 화면의 [단지 당근]에 당근에 올린 날짜가 최근인 순으로 보여요. 단지 글이 아니거나 광고·중복 글이면 숨기거나 삭제해 주세요.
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

      {sp.checked !== undefined && (
        <div className={`alert ${left > 0 ? "" : "ok"}`}>
          <b>{sp.checked}개를 확인했어요.</b>
          {Number(sp.gone) > 0 && ` 당근에서 삭제된 글 ${sp.gone}개는 주민 화면에서 숨겼어요.`}
          {Number(sp.fail) > 0 && ` ${sp.fail}개는 당근에서 읽지 못했어요.`}
          {left > 0 ? ` 아직 ${left}개 남았어요. [상태 확인]을 한 번 더 눌러 주세요.` : " 모두 확인했어요."}
        </div>
      )}
      {sp.removed !== undefined && (
        <div className="alert ok">
          <b>{sp.removed}개를 지웠어요.</b>
        </div>
      )}

      <div className="ocard" style={{ gap: 10 }}>
        <b>판매 상태 확인</b>
        <div className="mk-stat">
          <span>판매중 <b>{count((p) => !p.gone && p.status === "selling")}</b></span>
          <span>예약중 <b>{count((p) => !p.gone && p.status === "reserved")}</b></span>
          <span>거래완료 <b>{count((p) => !p.gone && p.status === "done")}</b></span>
          <span className="danger">당근에서 삭제됨 <b>{count((p) => p.gone)}</b></span>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          주민 화면은 빠르게 열리도록 매번 확인하지 않아요. 여기서 [상태 확인]을 누르면 당근에서 판매 상태와 올린 날짜를 다시 읽어요. 한 번에 10개씩 확인해요.
          {lastChecked && ` 마지막 확인: ${kst(lastChecked)}`}
        </p>
        <form action={checkMarketPosts}>
          <button className="btn">당근에서 상태 확인</button>
        </form>
        {closed > 0 && (
          <form action={deleteClosedMarketPosts} className="row" style={{ gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <label className="check small">
              <input type="checkbox" name="confirm" /> 확인
            </label>
            <button className="btn sm ghost" style={{ color: "var(--danger)" }}>
              거래완료·삭제된 글 {closed}개 지우기
            </button>
          </form>
        )}
      </div>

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
                  <b className={p.gone || p.status === "done" ? "danger" : undefined}>{statusText(p)}</b> ·{" "}
                  {p.price === null ? "가격 미정" : p.price === 0 ? "나눔" : formatWon(p.price)}
                  <br />
                  당근 등록 {p.postedAt ? `${kst(p.postedAt)} (${timeAgo(p.postedAt)})` : "날짜 모름"}
                  {p.checkedAt && ` · 확인 ${timeAgo(p.checkedAt)}`}
                  <br />
                  {p.hidden && "숨김 · "}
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
