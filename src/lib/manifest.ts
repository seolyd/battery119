// 홈 화면에 추가했을 때의 앱 정보. 문자 링크 화면에서 추가하면 그 화면이 바로 열리게 start_url을 바꾼다.
export function manifestJson(startUrl: string, id: string) {
  return {
    id,
    name: "우리단지 생활케어",
    short_name: "생활케어",
    description: "잠실 파크리오 입주민 전용 수거·배송 생활 서비스",
    start_url: startUrl,
    scope: "/",
    display: "standalone",
    background_color: "#fff8f1",
    theme_color: "#ff8a3d",
    lang: "ko",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

export function manifestResponse(startUrl: string, id: string): Response {
  return new Response(JSON.stringify(manifestJson(startUrl, id)), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}

/** 운영자 전용 앱. 고객 앱과 따로 설치되도록 id와 이름, 아이콘을 다르게 한다 */
export function adminManifestJson() {
  return {
    id: "/admin",
    name: "우리단지 생활케어 관리자",
    short_name: "생활케어 관리",
    description: "우리단지 생활케어 운영자 전용 앱",
    start_url: "/admin",
    // 관리자 앱은 /admin, /admin-login, /admin-app 만 맡는다.
    // "/"로 두면 고객 화면까지 관리자 앱 것으로 잡혀서, 고객 앱 설치 대신 관리자 앱이 뜬다.
    scope: "/admin",
    display: "standalone",
    orientation: "portrait",
    background_color: "#18212a",
    theme_color: "#18212a",
    lang: "ko",
    icons: [
      { src: "/admin-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/admin-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/admin-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
