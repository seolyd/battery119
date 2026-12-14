import { headers } from "next/headers";
import { InstallGuide } from "@/components/InstallGuide";
import { TrafficBeacon } from "@/components/TrafficBeacon";
import { PageViewBeacon } from "@/components/PageViewBeacon";

export const dynamic = "force-dynamic";
export const metadata = { title: "생활케어 앱 설치" };

// 고객 앱 설치 안내 (로그인 없이 열린다). 단톡방·전단에 이 주소를 올리면 된다.
export default async function InstallApp() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const url = `${proto}://${host}/install`;
  return (
    <div className="shell">
      <main className="content" style={{ paddingTop: "calc(32px + env(safe-area-inset-top, 0px))" }}>
        <div className="stack" style={{ alignItems: "center", textAlign: "center", gap: 10 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand-logo.svg" alt="" width={112} height={112} style={{ borderRadius: 26, boxShadow: "0 8px 24px rgb(0 0 0 / 0.12)" }} />
          <h1 className="h2">우리단지 생활케어 앱</h1>
          <p className="lead">휴대폰 홈 화면에 설치하면 앱처럼 바로 열리고, 수거·배송 알림도 받을 수 있어요.</p>
        </div>
        <InstallGuide url={url} label="생활케어 앱" iconName="생활케어" openHref="/" openLabel="생활케어 열기" />
        <div className="info">설치는 무료예요. 앱 스토어에서 받을 필요 없이 이 화면에서 바로 추가돼요.</div>
        <a className="btn ghost" href="/">
          설치하지 않고 바로 열기
        </a>
      </main>
      <TrafficBeacon />
      <PageViewBeacon />
    </div>
  );
}
