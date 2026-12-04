"use client";

import "./globals.css";
import { ErrorScreen } from "@/components/ErrorScreen";

// 맨 바깥 레이아웃에서 난 오류까지 받아서, 영어 오류 화면 대신 쉬운 안내를 보여 준다
export default function GlobalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ko">
      <body>
        <ErrorScreen {...props} />
      </body>
    </html>
  );
}
