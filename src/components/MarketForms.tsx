"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitMarketPost, type MarketFormState } from "@/app/(app)/market/actions";

/** 접힌 [내 당근 글 올리기] 한 줄. 누르면 안내와 입력칸이 펼쳐진다 */
export function MarketUpload({ loggedIn }: { loggedIn: boolean }) {
  const [state, action, pending] = useActionState<MarketFormState, FormData>(submitMarketPost, {});
  return (
    <details className="mk-upload" open={!!(state.error || state.ok) || undefined}>
      <summary>
        <span>＋ 내 당근 글 올리기</span>
        <span className="mk-upload-chev" aria-hidden="true">
          ›
        </span>
      </summary>
      <div className="mk-upload-body">
        <p className="mk-how">
          당근에서 <b>[공유하기]</b> 버튼을 누르고 <b>링크를 복사</b>하여 그대로 올려 주세요.
        </p>
        <p className="mk-warn">
          ⚠️ 단지 내 게시물이 아닌 내용은 관리자에 의해 즉시 삭제될 수 있으며, 광고성 글이나 같은 글을 중복 게재하면 계정이 삭제될 수 있습니다.
        </p>
        {loggedIn ? (
          <form action={action} className="mk-form">
            <textarea
              name="link"
              required
              rows={4}
              maxLength={1000}
              autoComplete="off"
              placeholder={"여기를 길게 눌러 붙여 넣기\n예) 당근에서 공유합니다. https://www.daangn.com/…"}
              aria-label="당근 링크"
              key={state.ok ? "sent" : "draft"}
            />
            <button className="btn" disabled={pending}>
              {pending ? "읽는 중…" : "올리기"}
            </button>
          </form>
        ) : (
          <Link href="/login?next=/market" className="btn">
            로그인하고 올리기
          </Link>
        )}
        {state.error && (
          <div className="alert err" role="alert">
            <b>{state.error}</b>
          </div>
        )}
        {state.ok && (
          <div className="alert ok">
            <b>{state.ok}</b>
          </div>
        )}
      </div>
    </details>
  );
}
