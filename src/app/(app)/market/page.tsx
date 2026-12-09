import { MarketUpload } from "@/components/MarketForms";
import { AppBar } from "@/components/ui";
import { sessionCustomerId } from "@/lib/auth";
import { formatWon } from "@/lib/domain";
import { checkDaangn, daangnThumb, MARKET_STATUS_LABEL, metaPatch, needsRefresh, postedTime, timeAgo, type MarketPost } from "@/lib/market";
import { getStore } from "@/lib/store";
import { deleteMyMarketPost } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "단지 당근" };

/** 당근에서 읽기를 시도한 시각. 실패한 글을 화면 열 때마다 다시 읽느라 느려지지 않게 30분 쉰다 */
const tried = new Map<string, number>();
const RETRY_MS = 30 * 60_000;

/** 제목이나 당근에 올린 날짜를 모르는 글은 처음 볼 때 당근에서 정보를 읽어 채워 둔다 (한 번에 4개까지) */
async function fillMissing(posts: MarketPost[]): Promise<MarketPost[]> {
  const store = getStore();
  const now = Date.now();
  const empty = posts.filter((p) => needsRefresh(p) && now - (tried.get(p.id) ?? 0) > RETRY_MS).slice(0, 4);
  for (const p of empty) tried.set(p.id, now);
  if (!empty.length) return posts;
  const filled = new Map<string, MarketPost>();
  await Promise.all(
    empty.map(async (p) => {
      const meta = await checkDaangn(p.url);
      try {
        // 당근에서 지워진 글은 숨긴다
        if (meta === "gone") filled.set(p.id, await store.updateMarketPost(p.id, { gone: true, hidden: true }));
        // 못 읽은 값은 그대로 둔다
        else if (meta?.title) filled.set(p.id, await store.updateMarketPost(p.id, metaPatch(meta)));
      } catch {
        /* 다음에 다시 시도한다 */
      }
    }),
  );
  return posts.map((p) => filled.get(p.id) ?? p).filter((p) => !p.hidden);
}

export default async function Market() {
  const [list, me] = await Promise.all([getStore().listMarketPosts({ visibleOnly: true }), sessionCustomerId()]);
  // 당근에 올린 시각이 최근인 글부터
  const posts = (await fillMissing(list)).sort((a, b) => Date.parse(postedTime(b)) - Date.parse(postedTime(a)));

  return (
    <>
      <AppBar title="단지 당근" />
      <main className="content mk">
        <section className="mk-hero">
          <h1>
            걸어서 만날 수 있는 당근 거래
            <br />
            믿을 수 있는 이웃과 함께 해요.
          </h1>
          <p className="mk-about">
            당근에 등록된 글 가운데 <b>우리 단지 글</b>만 모아 보여 드려요. 자세한 내용 확인과 거래는 당근 앱에서 해 주세요.
          </p>
        </section>
        <MarketUpload loggedIn={!!me} />

        {posts.length === 0 ? (
          <p className="muted" style={{ textAlign: "center", padding: "40px 0" }}>
            아직 올라온 글이 없어요.
          </p>
        ) : (
          <ul className="mk-list">
            {posts.map((p) => (
              <li key={p.id}>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="mk-item">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="mk-thumb" src={daangnThumb(p.imageUrl)!} alt="" loading="lazy" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="mk-thumb mk-noimg" aria-hidden="true">
                      🥕
                    </span>
                  )}
                  <span className="mk-body">
                    <span className="mk-title">{p.title || "당근에서 글 보기"}</span>
                    <span className="mk-meta">{[p.place, timeAgo(postedTime(p))].filter(Boolean).join(" · ")}</span>
                    <span className="mk-price">
                      {p.status !== "selling" && <span className={`mk-badge ${p.status}`}>{MARKET_STATUS_LABEL[p.status]}</span>}
                      {p.price === null ? "" : p.price === 0 ? "나눔 🧡" : formatWon(p.price)}
                    </span>
                  </span>
                </a>
                {me && p.customerId === me && (
                  <form action={deleteMyMarketPost.bind(null, p.id)} className="mk-mine">
                    <span className="small muted">내가 올린 글</span>
                    <button className="btn sm ghost">내리기</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="small muted" style={{ textAlign: "center" }}>
          글을 누르면 당근이 열려요. 거래는 당근에서 직접 해 주세요.
        </p>
      </main>
    </>
  );
}
