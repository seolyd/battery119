import type { Metadata, Viewport } from "next";

/** 운영자 화면 공통: 홈 화면에 추가하면 '생활케어 관리' 앱으로 따로 설치된다 */
export const adminMetadata: Metadata = {
  title: "생활케어 관리자",
  manifest: "/admin-app.webmanifest",
  appleWebApp: { title: "생활케어 관리", capable: true, statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

export const adminViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#18212a",
};
