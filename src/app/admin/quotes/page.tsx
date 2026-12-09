import Link from "next/link";
import { toSeoulDateTime } from "@/components/ui";
import { normalizePhone } from "@/lib/phone";
import { QUOTE_STATUS_LABEL, type QuoteRequest, type QuoteStatus } from "@/lib/quote";
import { getStore } from "@/lib/store";
import { addQuoteReply, removeQuoteReply, setQuoteStatus } from "./actions";

export const dynamic = "force-dynamic";

const OPEN: QuoteStatus[] = ["open", "asking"];

export default async function AdminQuotes({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show } = await searchParams;
  const all = await getStore().listQuotes();
  const todo = all.filter((q) => OPEN.includes(q.status));
  const list = show === "all" ? all : todo;

  return (
    <>
      <h1 className="h2">견적 문의</h1>
      <p className="small muted">
        주민이 남긴 견적 문의예요. 상가 업체에 물어보고 받은 답변을 [업체 견적 올리기]로 적어 주세요. 올리면 주민에게 알림이 가요.
      </p>
      <div className="seg">
        <Link href="/admin/quotes" aria-current={show !== "all" ? "true" : undefined}>
          처리할 문의 {todo.length}
        </Link>
        <Link href="/admin/quotes?show=all" aria-current={show === "all" ? "true" : undefined}>
          전체 {all.length}
        </Link>
      </div>

      {list.length === 0 && <p className="muted" style={{ textAlign: "center", padding: "30px 0" }}>처리할 견적 문의가 없어요.</p>}
      <div className="olist">
        {list.map((q) => (
          <QuoteCard key={q.id} q={q} />
        ))}
      </div>
    </>
  );
}

function QuoteCard({ q }: { q: QuoteRequest }) {
  return (
    <div className="ocard" style={{ gap: 10 }}>
      <div className="row">
        <b>{q.category}</b>
        <span className={`badge ${q.status === "answered" ? "ok" : q.status === "closed" ? "" : "warn"}`}>{QUOTE_STATUS_LABEL[q.status]}</span>
      </div>
      <span className="small muted">
        {q.dong}동 {q.ho}호 · {toSeoulDateTime(q.createdAt)}
        {q.wish && ` · ${q.wish}`}
      </span>
      <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{q.body}</p>
      <span className="small">
        {q.shareContact ? (
          <>
            업체에 연락처 전달 <b>가능</b>
            {q.phone && (
              <>
                {" · "}
                <a href={`tel:${q.phone}`}>{normalizePhone(q.phone)}</a>
              </>
            )}
          </>
        ) : (
          <span className="muted">업체에 연락처 전달 안 함 (앱으로만 답변)</span>
        )}
      </span>

      {q.replies.map((r, i) => (
        <div key={i} className="info" style={{ color: "var(--fg)" }}>
          <div className="row">
            <b>{r.vendor}</b>
            <b>{r.price}</b>
          </div>
          {r.note && <p style={{ whiteSpace: "pre-wrap", margin: "4px 0 0" }}>{r.note}</p>}
          <form action={removeQuoteReply.bind(null, q.id, i)} style={{ marginTop: 6 }}>
            <button className="btn sm ghost" style={{ color: "var(--danger)" }}>
              이 견적 지우기
            </button>
          </form>
        </div>
      ))}

      <details className="qt-admin-add">
        <summary>＋ 업체 견적 올리기</summary>
        <form action={addQuoteReply.bind(null, q.id)} className="stack" style={{ marginTop: 8 }}>
          <label className="field">
            업체 이름
            <input name="vendor" required maxLength={60} placeholder="예) 상가 1층 ○○인테리어" />
          </label>
          <label className="field">
            견적 금액
            <input name="price" maxLength={60} placeholder="예) 35만 원 / 현장 확인 후 안내" />
          </label>
          <label className="field">
            내용
            <textarea name="note" rows={3} maxLength={1000} placeholder="예) 자재 포함, 하루 작업. 방문 가능 시간: 평일 오전" />
          </label>
          <button className="btn">올리고 알림 보내기</button>
        </form>
      </details>

      <form action={setQuoteStatus.bind(null, q.id)} className="row" style={{ gap: 8 }}>
        <select name="status" defaultValue={q.status} aria-label="상태" style={{ flex: 1 }}>
          {(Object.keys(QUOTE_STATUS_LABEL) as QuoteStatus[]).map((s) => (
            <option key={s} value={s}>
              {QUOTE_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button className="btn sm">상태 저장</button>
      </form>
    </div>
  );
}
