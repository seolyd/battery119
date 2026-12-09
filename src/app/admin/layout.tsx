import { AdminNav } from "@/components/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { adminMetadata, adminViewport } from "@/lib/adminMeta";
import { getStore } from "@/lib/store";
import { adminLogout } from "../admin-login/actions";

export const dynamic = "force-dynamic";
export const metadata = adminMetadata;
export const viewport = adminViewport;

// 운영자 화면은 휴대폰 전용: 위에는 짧은 머리글, 아래에는 엄지로 누르는 메뉴
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [openInquiries, orders, openQuotes] = await Promise.all([
    getStore().listInquiries({ status: "open" }),
    getStore().listOrders({ statuses: ["PAYMENT_PENDING", "REQUESTED"] }),
    // 견적 표(0014)를 아직 안 만들었어도 관리자 화면은 열리게 한다
    getStore()
      .listQuotes({ statuses: ["open"] })
      .catch(() => []),
  ]);
  return (
    <div className="admin">
      <header className="admin-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/admin-logo.svg" alt="" width={28} height={28} style={{ borderRadius: 7 }} />
        <span className="brand">생활케어 관리</span>
        {/* 고객 앱 정보(manifest)를 새로 읽도록 페이지를 통째로 다시 연다 */}
        <a href="/" className="admin-top-link">
          고객 화면
        </a>
        <form action={adminLogout}>
          <button className="admin-top-link" style={{ border: 0, background: "none", cursor: "pointer" }}>
            로그아웃
          </button>
        </form>
      </header>
      <main className="admin-main">{children}</main>
      <AdminNav openInquiries={openInquiries.length} waiting={orders.length} openQuotes={openQuotes.length} />
    </div>
  );
}
