import { headers } from "next/headers";
import { InstallGuide } from "@/components/InstallGuide";
import { adminMetadata, adminViewport } from "@/lib/adminMeta";

export const dynamic = "force-dynamic";
export const metadata = { ...adminMetadata, title: "생활케어 관리자 앱 설치" };
export const viewport = adminViewport;

// 운영자 앱 설치 안내 (로그인 없이 열린다). 이 주소를 운영자 휴대폰으로 보내면 된다.
export default async function AdminApp() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const url = `${proto}://${host}/admin-app`;
  return (
    <div className="shell admin-shell">
      <main className="content" style={{ paddingTop: "calc(32px + env(safe-area-inset-top, 0px))" }}>
        <div className="stack" style={{ alignItems: "center", textAlign: "center", gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/admin-logo.svg" alt="" width={112} height={112} style={{ borderRadius: 26, boxShadow: "0 8px 24px rgb(0 0 0 / 0.18)" }} />
          <h1 className="h2">생활케어 관리자 앱</h1>
          <p className="lead">운영자 전용 앱이에요. 휴대폰 홈 화면에 설치하면 새 신청·입금·문의 알림을 바로 받을 수 있어요.</p>
        </div>
        <InstallGuide url={url} label="관리자 앱" iconName="생활케어 관리" openHref="/admin" openLabel="관리자 화면 열기" mobileOnly />
        <div className="info">
          설치한 뒤 처음 한 번만 관리자 비밀번호로 로그인하면 30일 동안 로그인이 유지돼요. 앱을 열고 &lsquo;오늘&rsquo; 화면에서 <b>알림 받기</b>를 눌러 주세요.
        </div>
        <a className="btn ghost" href="/admin">
          설치하지 않고 바로 열기
        </a>
      </main>
    </div>
  );
}
