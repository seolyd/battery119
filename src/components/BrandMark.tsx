// 우리단지 생활케어 로고.
// 주황 바탕의 둥근 사각형 안에 지붕과 창문, "우리단지"(흰색)와 "생활케어"(초록), 웃는 곡선.
// 원본: public/brand-logo.svg (글씨를 도형으로 바꿔 두어서 어느 기기에서나 똑같이 보인다)

export function BrandEmblem({ size = 56, alt = "우리단지 생활케어" }: { size?: number; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand-logo.svg" width={size} height={size} alt={alt} className="lockup-logo" />;
}

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`lockup${compact ? " compact" : ""}`}>
      <BrandEmblem size={compact ? 34 : 44} alt="" />
      <span className="lockup-text" aria-label="우리단지 생활케어">
        <span className="w">우리단지</span>
        <span className="s">생활케어</span>
      </span>
      <span className="lockup-tag">파크리오</span>
    </span>
  );
}
