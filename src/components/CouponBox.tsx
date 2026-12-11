import { InviteShare } from "@/components/InviteShare";
import { COUPON_AMOUNT, COUPON_LABEL, isUsable, REFERRAL_MAX, type Coupon } from "@/lib/coupon";
import { formatWon } from "@/lib/domain";
import { toSeoulDate } from "@/components/ui";

/** 내 정보: 쓸 수 있는 쿠폰과 친구 초대 링크 */
export function CouponBox({ coupons, inviteUrl }: { coupons: Coupon[]; inviteUrl: string | null }) {
  const now = new Date();
  const usable = coupons.filter((c) => isUsable(c, now)).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  const invited = coupons.filter((c) => c.kind === "referrer").length;
  return (
    <>
      <section className="card coupon-box" aria-label="내 쿠폰">
        <div className="row">
          <b>내 쿠폰</b>
          <span className="badge">{usable.length}장</span>
        </div>
        {usable.length ? (
          <ul className="coupon-list">
            {usable.map((c) => (
              <li key={c.id}>
                <b>{formatWon(c.amount)} 할인</b>
                <span className="small muted">
                  {COUPON_LABEL[c.kind]} · {toSeoulDate(c.expiresAt)}까지
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="small muted">지금 쓸 수 있는 쿠폰이 없어요.</span>
        )}
        <span className="small muted">신청하면 쿠폰이 자동으로 한 장 쓰여요. 신청을 취소하면 쿠폰은 돌려 드려요.</span>
      </section>
      {inviteUrl && (
        <section className="card accent" aria-label="친구 초대">
          <b>친구 초대하고 {formatWon(COUPON_AMOUNT)} 받기</b>
          <span className="small">
            이 링크로 가입한 이웃은 {formatWon(COUPON_AMOUNT)} 쿠폰 2장을 받아요 (신청 한 건에 한 장씩). 그 이웃이 첫 이용을 마치면 저도 {formatWon(COUPON_AMOUNT)} 쿠폰을 받아요.
          </span>
          <InviteShare url={inviteUrl} />
          <span className="small muted">
            지금까지 {invited}명 · 최대 {REFERRAL_MAX}명까지 · 같은 집 가족은 빼고요
          </span>
        </section>
      )}
    </>
  );
}
