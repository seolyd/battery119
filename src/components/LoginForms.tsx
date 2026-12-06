"use client";

import { useActionState, useState } from "react";
import { login, signup, type AuthState } from "@/app/(app)/login/actions";

function Err({ s }: { s: AuthState }) {
  return s.error ? (
    <div className="alert err" role="alert">
      <b>{s.error}</b>
    </div>
  ) : null;
}

function Unit({ s }: { s: AuthState }) {
  return (
    <div className="grid2">
      <label className="field">
        동
        <input name="dong" inputMode="numeric" maxLength={3} placeholder="215" defaultValue={s.dong} required autoComplete="off" />
      </label>
      <label className="field">
        호
        <input name="ho" inputMode="numeric" maxLength={4} placeholder="1203" defaultValue={s.ho} required autoComplete="off" />
      </label>
    </div>
  );
}

function PhoneField({ s, hint, autoComplete }: { s: AuthState; hint: string; autoComplete: string }) {
  return (
    <label className="field">
      휴대폰 번호
      <input name="phone" type="tel" inputMode="tel" maxLength={16} placeholder="010-1234-5678" defaultValue={s.phone} required autoComplete={autoComplete} />
      <span className="small">{hint}</span>
    </label>
  );
}

const pinProps = {
  type: "password",
  inputMode: "numeric" as const,
  maxLength: 4,
  pattern: "\\d{4}",
  placeholder: "숫자 4자리",
  required: true,
};

export function LoginForms({ next, startWithSignup }: { next: string; startWithSignup: boolean }) {
  const [mode, setMode] = useState<"login" | "signup">(startWithSignup ? "signup" : "login");
  const [ls, loginAction, loginPending] = useActionState<AuthState, FormData>(login, {});
  const [ss, signupAction, signupPending] = useActionState<AuthState, FormData>(signup, {});

  return (
    <>
      <nav className="filters" aria-label="로그인 또는 가입">
        <a href="#" aria-current={mode === "login" ? "true" : undefined} onClick={(e) => (e.preventDefault(), setMode("login"))}>
          로그인
        </a>
        <a href="#" aria-current={mode === "signup" ? "true" : undefined} onClick={(e) => (e.preventDefault(), setMode("signup"))}>
          처음이에요
        </a>
      </nav>

      {mode === "login" ? (
        <form action={loginAction} className="stack">
          <input type="hidden" name="next" value={next} />
          <Unit s={ls} />
          <PhoneField s={ls} hint="가입할 때 적은 번호예요." autoComplete="tel" />
          <label className="field">
            비밀번호
            <input name="pin" autoComplete="current-password" {...pinProps} />
          </label>
          <Err s={ls} />
          <button className="btn" disabled={loginPending}>
            {loginPending ? "확인하는 중…" : "로그인"}
          </button>
          <a href="/help/pin-reset" className="small muted" style={{ textAlign: "center" }}>
            비밀번호를 잊으셨나요?
          </a>
        </form>
      ) : (
        <form action={signupAction} className="stack">
          <input type="hidden" name="next" value={next} />
          <p className="lead">한 세대에 3명까지 가입할 수 있어요. 가족도 각자 휴대폰 번호로 가입해 주세요.</p>
          <Unit s={ss} />
          <div className="grid2">
            <label className="field">
              비밀번호
              <input name="pin" autoComplete="new-password" {...pinProps} />
            </label>
            <label className="field">
              비밀번호 확인
              <input name="pin2" autoComplete="new-password" {...pinProps} />
            </label>
          </div>
          <label className="field">
            이름 (선택)
            <input name="name" maxLength={20} placeholder="부르실 이름" />
          </label>
          <PhoneField s={ss} hint="로그인할 때 이 번호를 써요. 진행 상황 알림도 이 번호로 보내 드려요." autoComplete="tel" />
          <label className="agree">
            <input type="checkbox" name="resident" required />
            <span>잠실 파크리오 입주민이에요</span>
          </label>
          <Err s={ss} />
          <button className="btn" disabled={signupPending}>
            {signupPending ? "가입하는 중…" : "가입하고 시작하기"}
          </button>
        </form>
      )}
    </>
  );
}
