import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "우리단지 생활케어",
  description: "문 앞에 두면 수거하고, 다 되면 문 앞까지. 잠실 파크리오 입주민 전용 수거·배송 생활 서비스.",
  appleWebApp: { title: "생활케어", capable: true, statusBarStyle: "default" },
  manifest: "/app.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ff8a3d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Jua&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
