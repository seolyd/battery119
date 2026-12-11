import Link from "next/link";
import { COUPON_AMOUNT, COUPON_DAYS, isUsable, type Coupon } from "@/lib/coupon";
import { formatWon } from "@/lib/domain";

/** 가입 전: 가입 쿠폰 안내 (초대 링크로 왔으면 초대 쿠폰까지) */
export function SignupPromo({ invited, link = true }: { invited: boolean; link?: boolean }) {
  const total = invited ? COUPON_AMOUNT * 2 : COUPON_AMOUNT;
  const body = (
    <>
      <b>{invited ? "이웃의 초대로 오셨네요!" : "지금 가입하면"} 할인 쿠폰 {formatWon(total)}</b>
      <span>
        {invited ? `가입 쿠폰 ${formatWon(COUPON_AMOUNT)} + 초대 쿠폰 ${formatWon(COUPON_AMOUNT)}` : `첫 신청에 ${formatWon(COUPON_AMOUNT)} 할인`}
      </span>
      <span className="small muted">
        집(동·호수)마다 한 번 · 신청 한 건에 한 장 · 받은 날부터 {COUPON_DAYS}일
      </span>
    </>
  );
  return link ? (
    <Link href="/login?signup=1" className="promo" style={{ textDecoration: "none" }}>
      {body}
    </Link>
  ) : (
    <div className="promo">{body}</div>
  );
}

/** 로그인 뒤: 쓸 수 있는 쿠폰이 있으면 알려 준다 */
export function CouponReminder({ coupons }: { coupons: Coupon[] }) {
  const usable = coupons.filter((c) => isUsable(c));
  if (!usable.length) return null;
  return (
    <Link href="/me" className="promo" style={{ textDecoration: "none" }}>
      <b>
        쓸 수 있는 쿠폰 {usable.length}장 ({formatWon(usable.reduce((s, c) => s + c.amount, 0))})
      </b>
      <span>신청하면 자동으로 한 장씩 할인돼요</span>
    </Link>
  );
}
