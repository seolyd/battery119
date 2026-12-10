// 다른 앱 안에서 열린 브라우저(카카오톡·당근·네이버·인스타그램 등).
// 여기서는 홈 화면에 추가할 수 없고 알림도 켤 수 없어서, Safari·Chrome 으로 열도록 안내한다.

/** 당근 앱 안 브라우저는 TowneersApp(당근의 옛 회사 이름) 또는 Daangn·Karrot 을 알린다 */
const IN_APP = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|TowneersApp|Daangn|Karrot|DaumApps|everytimeApp|BAND\//i;

export function isInAppBrowser(ua: string): boolean {
  return IN_APP.test(ua);
}

/** 이 앱 이름 (안내 문구용) */
export function inAppName(ua: string): string {
  if (/TowneersApp|Daangn|Karrot/i.test(ua)) return "당근";
  if (/KAKAOTALK/i.test(ua)) return "카카오톡";
  if (/NAVER/i.test(ua)) return "네이버";
  if (/Instagram/i.test(ua)) return "인스타그램";
  if (/FBAN|FBAV/i.test(ua)) return "페이스북";
  if (/BAND\//i.test(ua)) return "밴드";
  return "이 앱";
}

/** 안드로이드에서 Chrome 으로 바로 여는 주소 (못 열면 그냥 무시된다) */
export function chromeIntentUrl(url: string): string {
  const u = new URL(url);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;end`;
}
