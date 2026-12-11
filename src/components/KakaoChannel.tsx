import { kakaoChannelUrl, kakaoChatUrl } from "@/lib/kakao";

const KAKAO_STYLE = { background: "#fee500", color: "#191600" } as const;

/** 카카오톡 채널 안내. KAKAO_CHANNEL_URL이 없으면 아무것도 그리지 않는다. */
export function KakaoChannelBox({ variant = "full" }: { variant?: "full" | "chat" }) {
  const home = kakaoChannelUrl();
  const chat = kakaoChatUrl();
  if (!home || !chat) return null;
  return (
    <div className="card flat" style={{ gap: 10 }}>
      <b>💬 카카오톡으로도 문의할 수 있어요</b>
      <span className="small muted">
        앱 문의와 카카오톡 채널, 둘 다 가능해요. 편한 쪽으로 남겨 주세요. 카카오톡으로 처음 말을 거실 때는 <b>동·호수와 휴대폰 번호 뒷자리 4개</b>를 함께 보내 주세요. 같은 집 가족과 구분하려고요.
        {variant === "full" && " 채널을 추가하면 공지도 받아 볼 수 있어요."}
      </span>
      <a className="btn" href={chat} target="_blank" rel="noopener noreferrer" style={KAKAO_STYLE}>
        카카오톡으로 문의하기
      </a>
      {variant === "full" && (
        <a className="btn ghost" href={home} target="_blank" rel="noopener noreferrer">
          카카오톡 채널 추가 (공지 받기)
        </a>
      )}
    </div>
  );
}
