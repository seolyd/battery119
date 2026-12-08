import Link from "next/link";
import { MarketSubmitForm } from "@/components/MarketForms";
import { AppBar } from "@/components/ui";
import { sessionCustomerId } from "@/lib/auth";
import { formatWon } from "@/lib/domain";
import { daangnThumb, fetchDaangnMeta, MARKET_STATUS_LABEL, needsRefresh, timeAgo, type MarketPost } from "@/lib/market";
import { getStore } from "@/lib/store";
import { deleteMyMarketPost } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "단지 당근" };

/** 당근에서 읽기를 시도한 시각. 실패한 글을 화면 열 때마다 다시 읽느라 느려지지 않게 30분 쉰다 */
const tried = new Map<string, number>();
const RETRY_MS = 30 * 60_000;

/** 제목이 비어 있는 글(관리자가 링크만 올린 글)은 처음 볼 때 당근에서 정보를 읽어 채워 둔다 */
async function fillMissing(posts: MarketPost[]): Promise<MarketPost[]> {
  const store = getStore();
  const now = Date.now();
  const empty = posts.filter((p) => needsRefresh(p) && now - (tried.get(p.id) ?? 0) > RETRY_MS).slice(0, 4);
  for (const p of empty) tried.set(p.id, now);
  if (!empty.length) return posts;
  const filled = new Map<string, MarketPost>();
  await Promise.all(
    empty.map(async (p) => {
      const meta = await fetchDaangnMeta(p.url);
      if (!meta?.title) return;
      try {
        filled.set(
          p.id,
          // 관리자가 링크만 올린 글이나 예전 방식으로 읽은 글이라서 당근 값으로 채운다 (못 읽은 값은 그대로 둔다)
          await store.updateMarketPost(p.id, {
            title: meta.title,
            imageUrl: meta.imageUrl ?? p.imageUrl,
            price: meta.price ?? p.price,
            place: meta.place ?? p.place,
            ...(meta.status ? { status: meta.status } : {}),
          }),
        );
      } catch {
        /* 다음에 다시 시도한다 */
      }
    }),
  );
  return posts.map((p) => filled.get(p.id) ?? p);
}

export default async function Market() {
  const [list, me] = await Promise.all([getStore().listMarketPosts({ visibleOnly: true }), sessionCustomerId()]);
  const posts = await fillMissing(list);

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
        </section>
        <div className="mk-notice">
          <p>
            당근에서 <b>[공유하기]</b> 버튼을 누르고 <b>링크를 복사</b>하여 그대로 올려 주세요.
          </p>
          <p className="mk-warn">
            단지 내 게시물이 아닌 내용은 관리자에 의해 즉시 삭제될 수 있으며, 광고성 글이나 같은 글을 중복 게재하면 계정이 삭제될 수 있습니다.
          </p>
          {me ? (
            <MarketSubmitForm />
          ) : (
            <Link href="/login?next=/market" className="btn">
              로그인하고 내 당근 글 올리기
            </Link>
          )}
        </div>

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
                    <span className="mk-meta">{[p.place, timeAgo(p.createdAt)].filter(Boolean).join(" · ")}</span>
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
