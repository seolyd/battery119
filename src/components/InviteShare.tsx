"use client";

import { useState } from "react";

/** 친구 초대 링크 보내기: 휴대폰 공유 창(카카오톡 등)이 있으면 그걸로, 없으면 복사 */
export function InviteShare({ url }: { url: string }) {
  const [done, setDone] = useState("");
  const text = "우리 파크리오 생활케어예요. 이 링크로 가입하면 5,000원 할인 쿠폰 2장을 받아요. (신청 한 건에 한 장씩)";
  return (
    <div className="stack" style={{ gap: 8 }}>
      <b id="invite-link" className="mono invite-link">
        {url}
      </b>
      <button
        type="button"
        className="btn"
        onClick={async () => {
          try {
            if (navigator.share) {
              await navigator.share({ title: "우리단지 생활케어", text, url });
              return;
            }
            await navigator.clipboard.writeText(`${text}\n${url}`);
            setDone("링크를 복사했어요. 카카오톡에 붙여 넣어 보내세요.");
          } catch (e) {
            if ((e as Error)?.name === "AbortError") return;
            setDone("길게 눌러 링크를 복사해 주세요.");
          }
        }}
      >
        친구에게 링크 보내기
      </button>
      {done && <span className="small muted">{done}</span>}
    </div>
  );
}
