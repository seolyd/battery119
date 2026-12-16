"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitKnifeOrder } from "@/app/(app)/order/actions";
import { BankNotice, PickupFields, pickupReady, type PickupState, type Profile } from "@/components/PickupFields";
import { formatWon } from "@/lib/domain";
import { KNIFE_CONDITIONS, KNIFE_DELIVERY_FEE, KNIFE_ITEMS, KNIFE_MAX_QTY, KNIFE_MIN_SUBTOTAL, knifeQuote } from "@/lib/knife";
import type { RuleField } from "@/lib/orderRules";
import { formatDay, VISIT_WINDOW } from "@/lib/schedule";
import { GuestGate } from "@/components/GuestGate";
import { saveDraft, takeDraft } from "@/lib/orderDraft";

interface KnifeDraft {
  qty: Record<string, number>;
  conditions: string[];
  memo: string;
}

const STEPS = ["맡길 칼·가위", "칼 상태", "수거 정보", "신청 확인"];
const FIELD_STEP: Record<RuleField, number> = { model: 0, conditions: 1, pickup: 2 };

const PACKAGING = {
  title: "칼 포장 안내를 확인했어요",
  body: "칼날을 신문지나 두꺼운 종이로 여러 번 감싸 테이프로 고정한 뒤, 봉투나 박스에 담아 문 앞에 두세요. 날이 드러나게 포장해서 생긴 사고나 파손은 책임지지 않아요.",
};

export function KnifeWizard({ pickupOptions, profile }: { pickupOptions: string[]; profile: Profile }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [conditions, setConditions] = useState<string[]>([]);
  const [memo, setMemo] = useState("");
  const [pickup, setPickup] = useState<PickupState>({ phone: profile.phone, doorCode: "", changeDoor: !profile.hasDoorCode, agree: false, pickupDate: pickupOptions[0] });
  const [error, setError] = useState<{ message: string; field?: RuleField } | null>(null);
  const [pending, start] = useTransition();

  const q = knifeQuote(qty);
  const full = q.count >= KNIFE_MAX_QTY;

  // 휴대폰의 뒤로 가기도 한 단계씩 돌아가게 한다
  useEffect(() => {
    window.history.replaceState({ ...window.history.state, wizardStep: 0 }, "");
    const onPop = (e: PopStateEvent) => {
      const s = e.state?.wizardStep;
      if (typeof s === "number") {
        setStep(s);
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // 가입하고 돌아왔으면 고르던 내용을 그대로 채우고 수거 정보 단계로 간다
  useEffect(() => {
    if (profile.guest) return;
    const d = takeDraft<KnifeDraft>("knife");
    if (!d) return;
    setQty(d.qty);
    setConditions(d.conditions);
    setMemo(d.memo);
    setStep(2);
    window.history.pushState({ ...window.history.state, wizardStep: 2 }, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (n: number, keepError = false) => {
    if (!keepError) setError(null);
    setStep(n);
    window.history.pushState({ ...window.history.state, wizardStep: n }, "");
    window.scrollTo({ top: 0 });
  };
  const back = () => {
    if (step === 0) return router.push("/order");
    setError(null);
    window.history.back();
  };

  const add = (code: string, d: number) =>
    setQty((cur) => {
      const n = Math.max(0, (cur[code] ?? 0) + d);
      if (d > 0 && full) return cur;
      return { ...cur, [code]: n };
    });

  const canNext = step === 0 ? q.count > 0 : step === 2 ? pickupReady(pickup) : true;

  function submit() {
    setError(null);
    start(async () => {
      const res = await submitKnifeOrder({
        qty,
        conditions,
        memo,
        phone: pickup.phone,
        doorCode: pickup.changeDoor ? pickup.doorCode : "",
        pickupDate: pickup.pickupDate,
        packagingAgreed: pickup.agree,
      });
      if (res?.error) setError({ message: res.error, field: res.field });
      else router.refresh();
    });
  }

  const totalText = q.count ? (q.needsQuote ? `${formatWon(q.total)}부터` : formatWon(q.total)) : "-";

  return (
    <div className="wizard" style={{ display: "contents" }}>
      <header className="appbar">
        <button type="button" className="back" onClick={back} aria-label="이전">
          ‹
        </button>
        <span className="title">{STEPS[step]}</span>
        <span className="sub mono">
          {step + 1} / {STEPS.length}
        </span>
      </header>
      <main className="content">
        <div className="steps" aria-hidden="true">
          {STEPS.map((s, i) => (
            <i key={s} className={i <= step ? "on" : ""} />
          ))}
        </div>

        {step === 0 && (
          <>
            <h1 className="h2">어떤 칼을 몇 개 맡기실까요?</h1>
            <p className="lead">날 길이(손잡이 빼고)로 골라 주세요. 잘 모르겠으면 비슷한 것으로 고르시면 받아서 확인해 드려요.</p>
            <div className="qtys">
              {KNIFE_ITEMS.map((it) => {
                const n = qty[it.code] ?? 0;
                return (
                  <div key={it.code} className={`qty${n ? " on" : ""}`}>
                    <span className="nm">
                      <b>{it.label}</b>
                      <small>{it.hint}</small>
                      <span className="pr">
                        {formatWon(it.price)}
                        {it.quote ? "부터" : ""}
                      </span>
                    </span>
                    <span className="ctl">
                      <button type="button" onClick={() => add(it.code, -1)} disabled={!n} aria-label={`${it.label} 하나 빼기`}>
                        −
                      </button>
                      <b className="mono" aria-live="polite">
                        {n}
                      </b>
                      <button type="button" onClick={() => add(it.code, 1)} disabled={full} aria-label={`${it.label} 하나 더하기`}>
                        +
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
            {full && <div className="info">한 번에 {KNIFE_MAX_QTY}개까지 맡길 수 있어요. 더 있으면 다음에 한 번 더 신청해 주세요.</div>}
            <div className="info">
              연마 금액은 최소 {formatWon(KNIFE_MIN_SUBTOTAL)}이에요. 개당 가격을 더한 금액이 {formatWon(KNIFE_MIN_SUBTOTAL)}을 넘으면 더한 금액을 받아요. 수거·배송비 {formatWon(KNIFE_DELIVERY_FEE)}은 따로 한 번만 받아요.
            </div>
            {q.count > 0 && q.minTopUp > 0 && (
              <div className="info">
                지금은 개당 합계가 {formatWon(q.itemsTotal)}이라 최소 금액 {formatWon(KNIFE_MIN_SUBTOTAL)}이 적용돼요. {formatWon(q.minTopUp)}어치 더 맡기셔도 금액이 같아요.
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="h2">칼 상태를 알려 주세요</h1>
            <p className="lead">해당하는 게 없으면 그냥 다음을 누르세요.</p>
            <div className="chips">
              {KNIFE_CONDITIONS.map((c) => (
                <label key={c}>
                  <input
                    type="checkbox"
                    checked={conditions.includes(c)}
                    onChange={(e) => setConditions((cur) => (e.target.checked ? [...cur, c] : cur.filter((x) => x !== c)))}
                  />
                  {c}
                </label>
              ))}
            </div>
            {conditions.length > 0 && (
              <div className="info">기본 연마로 어려우면 작업 전에 추가 금액을 먼저 알려 드려요. 동의하실 때만 작업해요.</div>
            )}
            <div className="info">톱니칼(빵칼)과 세라믹칼은 갈 수 없을 수 있어요. 받아서 확인한 뒤 작업 전에 연락드려요.</div>
            <label className="field">
              더 알려 주실 내용 (선택)
              <textarea value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={500} placeholder="예: 회칼은 한쪽 날이에요" />
            </label>
          </>
        )}

        {step === 2 && profile.guest && (
          <GuestGate
            price={q.needsQuote ? null : q.total}
            priceText={totalText}
            firstPickup={q.needsQuote ? null : pickupOptions[0] ?? null}
            next="/order?kind=knife"
            onSave={() => saveDraft("knife", { qty, conditions, memo } satisfies KnifeDraft)}
          />
        )}

        {step === 2 && !profile.guest && (
          <PickupFields
            profile={profile}
            state={pickup}
            onChange={(p) => setPickup((cur) => ({ ...cur, ...p }))}
            pickupOptions={pickupOptions}
            afterQuote={q.needsQuote}
            packaging={PACKAGING}
          />
        )}

        {step === 3 && (
          <>
            <h1 className="h2">신청 내용을 확인해 주세요</h1>
            <div className="bill">
              <div className="row">
                <b className="small">맡기실 칼·가위</b>
                <button type="button" className="btn sm ghost" onClick={() => go(0)}>
                  수정
                </button>
              </div>
              {q.items.map((i) => (
                <div key={i.code}>
                  <span>
                    {i.label} {i.qty}개
                  </span>
                  <span>
                    {formatWon(i.unitPrice * i.qty)}
                    {i.quote ? "부터" : ""}
                  </span>
                </div>
              ))}
              {q.minTopUp > 0 && (
                <div className="m">
                  <span>최소 연마 금액 맞춤</span>
                  <span>+{formatWon(q.minTopUp)}</span>
                </div>
              )}
              <div className="m">
                <span>수거·배송</span>
                <span>{formatWon(q.deliveryFee)}</span>
              </div>
              {!!profile.coupon && (
                <div className="m">
                  <span>쿠폰 할인</span>
                  <span>-{formatWon(profile.coupon)}</span>
                </div>
              )}
              <div className="tot">
                <span>결제 금액</span>
                <span>{q.count && profile.coupon ? (q.needsQuote ? `${formatWon(q.total)}부터 (쿠폰 할인 전)` : formatWon(Math.max(0, q.total - profile.coupon))) : totalText}</span>
              </div>
            </div>
            {conditions.length > 0 && (
              <div className="card flat">
                <span className="small muted">칼 상태</span>
                <span>{conditions.join(", ")}</span>
              </div>
            )}
            <div className="bill">
              <div className="row">
                <b className="small">수거 정보</b>
                <button type="button" className="btn sm ghost" onClick={() => go(2)}>
                  수정
                </button>
              </div>
              <div>
                <span className="m">주소</span>
                <span>
                  파크리오 {profile.dong}동 {profile.ho}호
                </span>
              </div>
              <div>
                <span className="m">연락처</span>
                <span>{pickup.phone}</span>
              </div>
              <div>
                <span className="m">수거</span>
                <span>{q.needsQuote ? "견적 확인 후" : `${formatDay(pickup.pickupDate)} ${VISIT_WINDOW}`}</span>
              </div>
              <div>
                <span className="m">결제</span>
                <span>계좌이체</span>
              </div>
            </div>
            {!q.needsQuote && <BankNotice bank={profile.bank} amount={formatWon(Math.max(0, q.total - (profile.coupon ?? 0)))} />}
            <div className="info">
              {q.needsQuote
                ? "특수 도구는 확인한 뒤 견적과 입금 계좌를 알려 드려요."
                : "갈 수 없는 칼이 있으면 작업 전에 연락드려요."}
            </div>
          </>
        )}

        {error && (
          <div className="alert err stack" role="alert" style={{ gap: 8 }}>
            <b>{error.message}</b>
            {error.field && FIELD_STEP[error.field] !== step && (
              <button type="button" className="btn sm ghost" style={{ alignSelf: "flex-start" }} onClick={() => go(FIELD_STEP[error.field!], true)}>
                고치러 가기
              </button>
            )}
          </div>
        )}
      </main>

      <div className="wizard-foot">
        <div className="row small">
          <span>{q.count ? `${q.count}개 · 수거·배송비 포함` : "예상 결제 금액"}</span>
          <b className="mono">{totalText}</b>
        </div>
        <div className="foot-btns">
          <button type="button" className="btn ghost" onClick={back}>
            이전
          </button>
          {step === 2 && profile.guest ? null : step < 3 ? (
            <button type="button" className="btn" disabled={!canNext} onClick={() => go(step + 1)}>
              다음
            </button>
          ) : (
            <button type="button" className="btn" disabled={pending} onClick={submit}>
              {pending ? "신청하는 중…" : q.needsQuote ? "견적 요청하기" : "신청하기"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
