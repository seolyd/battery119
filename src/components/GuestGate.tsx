"use client";

import Link from "next/link";
import { COUPON_AMOUNT } from "@/lib/coupon";
import { formatWon } from "@/lib/domain";
import { formatDay, VISIT_WINDOW } from "@/lib/schedule";

/** 가입 전 손님: 고르기는 다 해 보고, 주소가 필요한 단계에서만 가입을 받는다 */
export function GuestGate({
  price,
  priceText,
  firstPickup,
  next,
  onSave,
}: {
  /** 확정 금액 (견적이 필요하면 null) */
  price: number | null;
  priceText: string;
  firstPickup: string | null;
  /** 가입 뒤 돌아올 주소 */
  next: string;
  /** 고른 내용을 보관한다 */
  onSave: () => void;
}) {
  const q = encodeURIComponent(next);
  return (
    <>
      <h1 className="h2">이제 집 주소만 알려 주세요</h1>
      <div className="bill">
        <div>
          <span>예상 금액</span>
          <span>{priceText}</span>
        </div>
        <div className="m">
          <span>가입 쿠폰</span>
          <span>-{formatWon(COUPON_AMOUNT)}</span>
        </div>
        <div className="tot">
          <span>가입하면</span>
          <span>{price != null ? formatWon(Math.max(0, price - COUPON_AMOUNT)) : "견적 후 안내"}</span>
        </div>
      </div>
      {firstPickup && (
        <div className="info">
          가장 빠른 수거: <b>{formatDay(firstPickup)} {VISIT_WINDOW}</b>
        </div>
      )}
      <div className="card flat">
        <b>가입은 30초면 끝나요</b>
        <span className="small muted">동·호수, 휴대폰 번호, 숫자 4자리 비밀번호만 적으면 돼요. 고르신 내용은 그대로 이어져요.</span>
        <span className="small muted">쿠폰은 집(동·호수)마다 한 번 받을 수 있어요.</span>
      </div>
      <Link href={`/login?signup=1&next=${q}`} className="btn" onClick={onSave}>
        가입하고 이어서 신청하기
      </Link>
      <Link href={`/login?signup=0&next=${q}`} className="btn ghost" onClick={onSave}>
        이미 가입했어요 (로그인)
      </Link>
    </>
  );
}
