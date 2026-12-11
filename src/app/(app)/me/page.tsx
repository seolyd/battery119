import Link from "next/link";
import { ProfileForm } from "@/components/ProfileForm";
import { AppBar } from "@/components/ui";
import { PushOptIn } from "@/components/PushOptIn";
import { KakaoChannelBox } from "@/components/KakaoChannel";
import { requireUser } from "@/lib/auth";
import { pushKeys } from "@/lib/push";
import { logout } from "../login/actions";
import { CouponBox } from "@/components/CouponBox";
import { myCoupons, myRefCode } from "@/lib/couponServer";
import { appUrl } from "@/lib/notify";

export const dynamic = "force-dynamic";

export default async function Me() {
  const session = await requireUser("/me");
  const c = session.customer;
  const [coupons, code] = await Promise.all([myCoupons(c.id), myRefCode(c.id)]);

  return (
    <>
      <AppBar title="내 정보" me={false} />
      <main className="content">
        <div className="card flat">
          <span className="small muted">우리 집</span>
          <b>
            파크리오 {c.dong}동 {c.ho}호
          </b>
        </div>
        <CouponBox coupons={coupons} inviteUrl={code ? `${appUrl()}/r/${code}` : null} />
        <PushOptIn publicKey={pushKeys()?.publicKey ?? null} />
        <ProfileForm name={c.name ?? ""} phone={c.phone ?? ""} hasDoorCode={!!c.doorCodeEnc} />
        <KakaoChannelBox />
        <Link href="/install" className="btn ghost">
          홈 화면에 앱 설치하기
        </Link>
        <Link href="/help" className="btn ghost">
          문의하기
        </Link>
        <Link href="/prices" className="btn ghost">
          가격 보기
        </Link>
        <form action={logout}>
          <button className="btn ghost">로그아웃</button>
        </form>
      </main>
    </>
  );
}
