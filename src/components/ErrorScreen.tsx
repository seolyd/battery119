"use client";

import { useEffect } from "react";

// 새 버전이 배포된 뒤 예전 화면에서 버튼을 누르면 파일·서버 동작을 못 찾아 오류가 난다.
// 그런 오류는 한 번만 자동으로 새로고침해서 새 버전을 받는다.
const STALE = /ChunkLoadError|Loading chunk|Failed to load|dynamically imported module|Server Action|Failed to fetch|NetworkError|Load failed/i;
const KEY = "auto-reload-at";

export function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    if (!STALE.test(`${error?.name} ${error?.message}`)) return;
    try {
      const last = Number(sessionStorage.getItem(KEY) ?? 0);
      if (Date.now() - last < 30_000) return; // 30초 안에 또 나면 무한 새로고침을 막는다
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {}
    window.location.reload();
  }, [error]);

  return (
    <main className="content" style={{ minHeight: "70vh", justifyContent: "center", textAlign: "center" }}>
      <h1 className="h2">잠시 문제가 생겼어요</h1>
      <p className="lead">인터넷 연결이 약하거나 앱이 새로 바뀌었을 수 있어요. 아래 버튼을 눌러 주세요.</p>
      <button type="button" className="btn" onClick={() => window.location.reload()}>
        다시 불러오기
      </button>
      <button type="button" className="btn ghost" onClick={() => (window.location.href = "/")}>
        처음 화면으로
      </button>
      {error?.digest && <p className="small muted">오류 번호 {error.digest}</p>}
    </main>
  );
}
