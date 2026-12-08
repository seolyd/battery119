"use client";

import { useActionState } from "react";
import { answerInquiry, releaseAccountFromInquiry, type AdminHelpState } from "@/app/admin/inquiries/actions";

function Msg({ s }: { s: AdminHelpState }) {
  if (s.error)
    return (
      <div className="alert err" role="alert">
        <b>{s.error}</b>
      </div>
    );
  if (!s.ok) return null;
  return (
    <div className="info">
      {s.ok}
      {s.pin && (
        <div className="mono" style={{ fontSize: 22, fontWeight: 600, color: "var(--fg)", marginTop: 4 }}>
          {s.pin}
        </div>
      )}
    </div>
  );
}

export function AnswerForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<AdminHelpState, FormData>(answerInquiry.bind(null, id), {});
  return (
    <form action={action} className="stack" style={{ gap: 6 }}>
      <label className="field">
        답변
        <textarea name="answer" required maxLength={2000} rows={3} />
      </label>
      <Msg s={state} />
      <button className="btn sm" disabled={pending}>
        {pending ? "등록하는 중…" : "답변 등록하고 알림 보내기"}
      </button>
    </form>
  );
}

/** 비밀번호를 잊은 고객: 가입 정보를 확인한 뒤 계정을 삭제해 다시 가입하게 한다 */
export function ReleaseAccountAction({ id }: { id: string }) {
  const [state, action, pending] = useActionState<AdminHelpState, FormData>(releaseAccountFromInquiry.bind(null, id), {});
  return (
    <form action={action} className="stack" style={{ gap: 6 }}>
      <span className="small muted">계정을 삭제하면 고객이 같은 동·호수와 번호로 다시 가입할 수 있어요. 주문 기록은 남아요.</span>
      {!state.ok && (
        <label className="check">
          <input type="checkbox" name="confirm" /> 동·호수와 휴대폰 번호가 가입 정보와 맞는 걸 확인했어요
        </label>
      )}
      <Msg s={state} />
      {!state.ok && (
        <button className="btn sm" disabled={pending}>
          {pending ? "삭제하는 중…" : "계정 삭제하기"}
        </button>
      )}
    </form>
  );
}
