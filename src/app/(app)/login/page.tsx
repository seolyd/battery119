import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MEMBER_COOKIE } from "@/lib/loginRules";
import { LoginForms } from "@/components/LoginForms";
import { AppBar } from "@/components/ui";
import { getSession, safeNext } from "@/lib/auth";
import { isDemoMode } from "@/lib/store";
import { SignupPromo } from "@/components/SignupPromo";
import { invitedByCookie } from "@/lib/couponServer";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; signup?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getSession()) redirect(next);
  // 처음 온 사람은 가입 화면을, 이 브라우저로 로그인한 적 있으면 로그인 화면을 먼저 보여 준다
  const member = (await cookies()).has(MEMBER_COOKIE);
  const startWithSignup = sp.signup === "1" ? true : sp.signup === "0" ? false : !member;

  return (
    <>
      <AppBar title="로그인" back="/" me={false} />
      <main className="content">
        <h1 className="h2">동·호수로 시작하기</h1>
        <p className="lead">파크리오 동·호수, 휴대폰 번호, 숫자 4자리 비밀번호면 돼요. 가입은 30초면 끝나요.</p>
        {isDemoMode() && <div className="info">데모 모드예요. 가입한 정보는 서버를 다시 시작하면 사라져요.</div>}
        <SignupPromo invited={await invitedByCookie()} link={false} />
        <LoginForms next={next} startWithSignup={startWithSignup} />
      </main>
    </>
  );
}
