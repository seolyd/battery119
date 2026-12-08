import { PinResetForm } from "@/components/HelpForms";
import { AppBar } from "@/components/ui";

export const dynamic = "force-dynamic";

// 로그인 없이 쓰는 화면
export default function PinReset() {
  return (
    <>
      <AppBar title="비밀번호를 잊었어요" back="/login" me={false} />
      <main className="content">
        <p className="lead">
          비밀번호는 문자로 보내 드리지 않아요. 아래에 <b>가입 정보(동·호수, 가입한 휴대폰 번호)</b>를 보내 주시면 확인한 뒤 계정을 삭제해 드려요.
          이후 같은 동·호수와 번호로 <b>다시 가입</b>하시면 돼요.
        </p>
        <PinResetForm />
      </main>
    </>
  );
}
