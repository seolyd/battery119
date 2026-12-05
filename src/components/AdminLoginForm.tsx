"use client";

import { useActionState } from "react";
import { adminLogin } from "@/app/admin-login/actions";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<{ error?: string }, FormData>(adminLogin, {});
  return (
    <form action={action} className="stack">
      <label className="field">
        관리자 휴대폰 번호
        <input name="phone" type="tel" inputMode="tel" autoComplete="username" placeholder="010-0000-0000" maxLength={16} required autoFocus />
      </label>
      <label className="field">
        비밀번호
        <input name="pin" type="password" inputMode="numeric" autoComplete="current-password" maxLength={20} required />
      </label>
      {state.error && (
        <div className="alert err" role="alert">
          <b>{state.error}</b>
        </div>
      )}
      <button className="btn" disabled={pending}>
        {pending ? "확인하는 중…" : "관리자 로그인"}
      </button>
    </form>
  );
}
