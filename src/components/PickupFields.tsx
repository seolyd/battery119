"use client";

import { isValidPhone } from "@/lib/phone";
import { formatDay, VISIT_WINDOW } from "@/lib/schedule";

export interface Profile {
  dong: string;
  ho: string;
  phone: string;
  hasDoorCode: boolean;
  /** 입금 계좌 안내 문장 */
  bank: string;
  /** 자동으로 쓰일 쿠폰 금액 (없으면 0) */
  coupon?: number;
  /** 로그인 전: 주소가 필요한 단계에서 가입을 받는다 */
  guest?: boolean;
}

export interface PickupState {
  phone: string;
  doorCode: string;
  changeDoor: boolean;
  agree: boolean;
  /** 고른 수거일 */
  pickupDate: string;
}

export function pickupReady(s: PickupState): boolean {
  return isValidPhone(s.phone) && (!s.changeDoor || s.doorCode.trim().length > 0) && s.agree && !!s.pickupDate;
}

/** 수거 정보 단계 (배터리·칼 신청 공통) */
export function PickupFields({
  profile,
  state,
  onChange,
  pickupOptions,
  afterQuote,
  packaging,
}: {
  profile: Profile;
  state: PickupState;
  onChange: (patch: Partial<PickupState>) => void;
  /** 고를 수 있는 수거일 5개 */
  pickupOptions: string[];
  /** 견적을 먼저 받아야 하는 신청이면 수거일을 미리 말하지 않는다 */
  afterQuote: boolean;
  /** 포장 안내 문장 */
  packaging: { title: string; body: string };
}) {
  const { phone, doorCode, changeDoor, agree, pickupDate } = state;
  return (
    <>
      <h1 className="h2">수거 정보를 알려 주세요</h1>
      <div className="card flat">
        <div className="row">
          <span className="small muted">수거·배송 주소</span>
          <b>
            파크리오 {profile.dong}동 {profile.ho}호
          </b>
        </div>
      </div>
      {profile.hasDoorCode && !changeDoor ? (
        <div className="card flat">
          <div className="row">
            <span className="small muted">공동현관 비밀번호</span>
            <span>저장된 번호 사용</span>
          </div>
          <button type="button" className="btn sm ghost" style={{ alignSelf: "flex-start" }} onClick={() => onChange({ changeDoor: true })}>
            번호가 바뀌었어요
          </button>
        </div>
      ) : (
        <label className="field">
          공동현관 비밀번호
          <input type="password" autoComplete="off" placeholder="예: 1234#" value={doorCode} maxLength={30} onChange={(e) => onChange({ doorCode: e.target.value })} />
          <span className="small">암호화해서 저장하고, 수거·배송하는 운영자만 확인해요.</span>
        </label>
      )}
      {isValidPhone(profile.phone) ? (
        // 같은 집에 가족이 따로 가입할 수 있어서, 연락처는 로그인한 계정 번호로만 받는다
        <div className="card flat">
          <div className="row">
            <span className="small muted">연락처 (내 계정 번호)</span>
            <b className="mono">{profile.phone}</b>
          </div>
          <span className="small muted">입금 안내와 수거·배송 일정을 이 번호로 알려 드려요. 번호를 바꾸려면 &lsquo;내 정보&rsquo;에서 바꿔 주세요.</span>
        </div>
      ) : (
        <label className="field">
          연락처
          <input type="tel" inputMode="tel" placeholder="010-1234-5678" value={phone} maxLength={16} onChange={(e) => onChange({ phone: e.target.value })} />
          {phone.trim() && !isValidPhone(phone) && <span className="small" style={{ color: "var(--danger)" }}>휴대폰 번호 10~11자리를 적어 주세요.</span>}
          <span className="small">입금 안내, 수거·배송 일정을 알려 드릴 때 써요. 내 계정 번호로도 저장돼요.</span>
        </label>
      )}
      {afterQuote ? (
        <div className="card accent">
          <div className="row">
            <b>수거 날짜</b>
            <span className="badge">견적 확인 후</span>
          </div>
          <span>견적을 확인하고 입금하면 수거일을 알려 드려요</span>
        </div>
      ) : (
        <fieldset className="field pick-days">
          <legend>수거 날짜를 골라 주세요</legend>
          <div className="day-grid">
            {pickupOptions.map((d) => (
              <button
                key={d}
                type="button"
                className={`day-btn${d === pickupDate ? " on" : ""}`}
                aria-pressed={d === pickupDate}
                onClick={() => onChange({ pickupDate: d })}
              >
                {formatDay(d)}
              </button>
            ))}
          </div>
          <span className="small">
            고른 날 저녁 {VISIT_WINDOW}에 가지러 가요. 수거는 월~금에 해요. 낮 12시가 지나면 다음 날부터 고를 수 있어요.
          </span>
        </fieldset>
      )}
      <label className="agree">
        <input type="checkbox" checked={agree} onChange={(e) => onChange({ agree: e.target.checked })} />
        <span>
          <b>{packaging.title}</b>
          <span className="small muted" style={{ display: "block" }}>
            {packaging.body}
          </span>
        </span>
      </label>
    </>
  );
}

/** 신청 확인 단계의 입금 안내. 입금한 뒤 '입금 완료'를 눌러 달라고 알려 준다 */
export function BankNotice({ bank, amount }: { bank: string; amount: string }) {
  return (
    <div className="card accent">
      <div className="row">
        <b>입금 안내</b>
        <span className="badge">계좌이체</span>
      </div>
      <div className="row">
        <span className="muted small">금액</span>
        <b className="mono">{amount}</b>
      </div>
      <div className="row">
        <span className="muted small">계좌</span>
        <b className="small" style={{ textAlign: "right" }}>
          {bank}
        </b>
      </div>
      <span className="small muted">입금자명은 신청하신 분 성함이나 동·호수로 해 주세요.</span>
      <b style={{ color: "var(--accent)" }}>입금 후에는 내 주문 화면에서 &lsquo;입금 완료&rsquo; 버튼을 꼭 눌러 주세요.</b>
    </div>
  );
}
