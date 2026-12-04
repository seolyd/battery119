"use client";

import { useState, useTransition } from "react";
import { reportPayment } from "@/app/(app)/orders/[id]/actions";

/** 진행 상황의 '입금 대기' 아래에 보이는 입금 완료 버튼 */
export function PaymentReportButton({ orderId, reported }: { orderId: string; reported: boolean }) {
  const [done, setDone] = useState(reported);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (done)
    return (
      <div className="card flat" role="status">
        <b>입금 완료를 알려 주셨어요</b>
        <span className="small muted">통장을 확인하면 수거 일정을 알려 드려요. 확인까지 조금 걸릴 수 있어요.</span>
      </div>
    );

  return (
    <div className="stack" style={{ gap: 8 }}>
      <button
        type="button"
        className="btn"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await reportPayment(orderId);
            if (r.ok) setDone(true);
            else setError(r.error ?? "다시 눌러 주세요.");
          })
        }
      >
        {pending ? "알리는 중…" : "입금 완료"}
      </button>
      <span className="small muted">입금하신 뒤에 꼭 눌러 주세요. 운영자에게 바로 알림이 가요.</span>
      {error && (
        <div className="alert err" role="alert">
          <b>{error}</b>
        </div>
      )}
    </div>
  );
}
