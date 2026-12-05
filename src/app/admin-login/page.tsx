import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { adminCredentials, isAdmin } from "@/lib/auth";
import { adminMetadata, adminViewport } from "@/lib/adminMeta";
import { isDemoMode } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = adminMetadata;
export const viewport = adminViewport;

export default async function AdminLogin() {
  if (await isAdmin()) redirect("/admin");
  const configured = !!adminCredentials();
  return (
    <div className="shell">
      <header className="appbar">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/admin-logo.svg" alt="" width={32} height={32} style={{ borderRadius: 8 }} />
        <span className="title">생활케어 관리자</span>
      </header>
      <main className="content">
        {configured ? (
          <>
            {isDemoMode() && !process.env.ADMIN_PIN && <div className="info">데모 모드: 010-0000-0000 / 0000</div>}
            <AdminLoginForm />
          </>
        ) : (
          <div className="alert err">
            <b>관리자 번호·비밀번호가 설정되지 않았어요.</b> 배포 설정(환경 변수)에 ADMIN_PHONE과 ADMIN_PIN을 넣어 주세요.
          </div>
        )}
      </main>
    </div>
  );
}
