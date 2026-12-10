import Link from "next/link";
import { PushOptIn } from "@/components/PushOptIn";
import { AppBar, toSeoulDateTime } from "@/components/ui";
import { pushKeys } from "@/lib/push";
import { sessionCustomerId } from "@/lib/auth";
import { QUOTE_BIG, QUOTE_SMALL, QUOTE_STATUS_LABEL, type QuoteCategory, type QuoteRequest } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { closeMyQuote } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "견적 문의" };

const href = (c: QuoteCategory) => `/quote/new?c=${encodeURIComponent(c.key)}`;

const badge = (q: QuoteRequest) => (q.status === "answered" ? "ok" : q.status === "closed" ? "" : "warn");

export default async function Quote({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const [{ sent }, me] = await Promise.all([searchParams, sessionCustomerId()]);
  const mine = me ? await getStore().listQuotes({ customerId: me }) : [];

  return (
    <>
      <AppBar title="견적 문의" />
      <main className="content qt">
        <section className="qt-hero">
          <h1>
            아파트 상가 전문 업체의
            <br />
            시공 및 수리 견적을 받아 드립니다.
          </h1>
          <p>중개 수수료는 받지 않아요.</p>
        </section>

        {sent && (
          <div className="alert ok">
            <b>견적 문의를 보냈어요.</b> 업체 답변이 오면 아래 [내 견적 문의]에서 확인할 수 있어요.
          </div>
        )}
        {sent && <PushOptIn publicKey={pushKeys()?.publicKey ?? null} note="알림을 안 켜도 [견적 문의] 메뉴에서 답변을 확인할 수 있어요." />}

        <nav className="qt-grid" aria-label="견적 받을 항목">
          {QUOTE_BIG.map((c) => (
            <Link key={c.key} href={href(c)} className="qt-box big">
              <span className="qt-ico" aria-hidden="true">
                {c.emoji}
              </span>
              <b>{c.key}</b>
              <span className="qt-sub">{c.sub}</span>
            </Link>
          ))}
          {QUOTE_SMALL.map((c) => (
            <Link key={c.key} href={href(c)} className="qt-box">
              <span className="qt-ico" aria-hidden="true">
                {c.emoji}
              </span>
              <b>{c.key}</b>
            </Link>
          ))}
        </nav>

        {mine.length > 0 && (
          <>
            <div className="label">내 견적 문의</div>
            <div className="list">
              {mine.map((q) => (
                <div key={q.id} className="card">
                  <div className="row">
                    <b>{q.category}</b>
                    <span className={`badge ${badge(q)}`}>{QUOTE_STATUS_LABEL[q.status]}</span>
                  </div>
                  <span className="small muted">
                    {toSeoulDateTime(q.createdAt)}
                    {q.wish && ` · ${q.wish}`}
                  </span>
                  <p style={{ whiteSpace: "pre-wrap" }}>{q.body}</p>
                  {q.replies.map((r, i) => (
                    <div key={i} className="info qt-reply">
                      <div className="row">
                        <b>{r.vendor}</b>
                        {r.price && <b className="qt-price">{r.price}</b>}
                      </div>
                      {r.note && <p style={{ whiteSpace: "pre-wrap", margin: "4px 0 0" }}>{r.note}</p>}
                    </div>
                  ))}
                  {q.status !== "closed" && q.replies.length === 0 && (
                    <span className="small muted">업체에 물어보고 있어요. 답변이 오면 알려 드릴게요.</span>
                  )}
                  {q.status !== "closed" && (
                    <form action={closeMyQuote.bind(null, q.id)}>
                      <button className="btn sm ghost">{q.replies.length ? "견적 그만 받기" : "문의 취소"}</button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
        <p className="small muted" style={{ textAlign: "center" }}>
          업체와의 계약·공사는 업체와 직접 하시면 돼요. 궁금한 점은 [문의하기]로 남겨 주세요.
        </p>
      </main>
    </>
  );
}
