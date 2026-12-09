"use client";

import { useActionState } from "react";
import { sendQuote, type QuoteFormState } from "@/app/(app)/quote/actions";
import { QUOTE_WHEN, type QuoteCategory } from "@/lib/quote";

export function QuoteForm({ category, hasPhone }: { category: QuoteCategory; hasPhone: boolean }) {
  const [state, action, pending] = useActionState<QuoteFormState, FormData>(sendQuote, {});
  return (
    <form action={action} className="stack">
      <input type="hidden" name="category" value={category.key} />
      <label className="field">
        어떤 작업이 필요하세요?
        <textarea name="body" required maxLength={1000} rows={5} placeholder={category.hint} />
      </label>
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ marginBottom: 8 }}>언제쯤 하고 싶으세요?</legend>
        <div className="chips">
          {QUOTE_WHEN.map((w, i) => (
            <label key={w}>
              <input type="radio" name="wish" value={w} defaultChecked={i === QUOTE_WHEN.length - 1} />
              {w}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" name="shareContact" defaultChecked={hasPhone} disabled={!hasPhone} />
        업체가 현장을 봐야 하면 제 연락처와 동·호수를 알려 줘도 돼요
      </label>
      {!hasPhone && <p className="small muted">내 정보에 휴대폰 번호를 저장하면 업체 연락을 받을 수 있어요.</p>}
      {state.error && (
        <div className="alert err" role="alert">
          <b>{state.error}</b>
        </div>
      )}
      <button className="btn" disabled={pending}>
        {pending ? "보내는 중…" : "견적 문의 보내기"}
      </button>
    </form>
  );
}
