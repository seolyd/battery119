"use client";

import { useActionState } from "react";
import { submitMarketPost, type MarketFormState } from "@/app/(app)/market/actions";

export function MarketSubmitForm() {
  const [state, action, pending] = useActionState<MarketFormState, FormData>(submitMarketPost, {});
  return (
    <form action={action} className="mk-form">
      <label className="field">
        당근 링크 붙여 넣기
        <textarea
          name="link"
          required
          rows={2}
          maxLength={1000}
          placeholder={"당근에서 이 글을 확인해보세요!\nhttps://www.daangn.com/articles/..."}
          key={state.ok ? "sent" : "draft"}
        />
      </label>
      {state.error && (
        <div className="alert err" role="alert">
          <b>{state.error}</b>
        </div>
      )}
      {state.ok && <div className="alert ok"><b>{state.ok}</b></div>}
      <button className="btn" disabled={pending}>
        {pending ? "당근에서 읽는 중…" : "올리기"}
      </button>
    </form>
  );
}
