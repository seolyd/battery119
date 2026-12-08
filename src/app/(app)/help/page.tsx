import { InquiryForm } from "@/components/HelpForms";
import { KakaoChannelBox } from "@/components/KakaoChannel";
import { kakaoChannelUrl } from "@/lib/kakao";
import { AppBar, toSeoulDateTime } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { inquiryText, inquiryTopic } from "@/lib/inquiry";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Help({ searchParams }: { searchParams: Promise<{ order?: string; topic?: string }> }) {
  const { order, topic } = await searchParams;
  const session = await requireUser(order ? `/help?order=${order}` : topic === "items" ? "/help?topic=items" : topic === "market" ? "/help?topic=market" : "/help");
  const store = getStore();
  const [orders, inquiries] = await Promise.all([store.listOrdersByCustomer(session.userId), store.listInquiries({ customerId: session.userId })]);
  const orderLabel = new Map(orders.map((o) => [o.id, `${o.orderNo} · ${o.brand} ${o.modelName}`.slice(0, 60)]));

  return (
    <>
      <AppBar title="문의하기" back="/" />
      <main className="content">
        <p className="lead">
          궁금한 점을 남겨 주세요. 답변은 앱을 통해 알려 드려요. 문의하기 메뉴에서 확인할 수 있어요.
          {kakaoChannelUrl() && " 카카오톡 채널로 물어보셔도 돼요."}
        </p>
        <KakaoChannelBox variant="chat" />
        {!session.customer.phone && (
          <div className="alert">
            <b>연락처가 없어요.</b> 내 정보에 휴대폰 번호를 저장하면 답변 알림을 받을 수 있어요.
          </div>
        )}
        <InquiryForm
          orders={orders.slice(0, 10).map((o) => ({ id: o.id, label: orderLabel.get(o.id)! }))}
          defaultOrderId={order && orderLabel.has(order) ? order : null}
          defaultTopic={topic === "items" ? "맡길 품목 늘려주세요" : topic === "market" ? "단지 당근 공유" : order ? "주문·진행 문의" : null}
        />

        {inquiries.length > 0 && (
          <>
            <div className="label">지난 문의</div>
            <div className="list">
              {inquiries.map((q) => (
                <div key={q.id} className="card">
                  <div className="row">
                    <span className="small muted">{toSeoulDateTime(q.createdAt)}</span>
                    <span className={`badge ${q.status === "answered" ? "ok" : "warn"}`}>{q.status === "answered" ? "답변 완료" : "답변 대기"}</span>
                  </div>
                  {q.orderId && orderLabel.get(q.orderId) && <span className="small muted">{orderLabel.get(q.orderId)}</span>}
                  {inquiryTopic(q.body) && <span className="small muted">{inquiryTopic(q.body)}</span>}
                  <p style={{ whiteSpace: "pre-wrap" }}>{inquiryText(q.body)}</p>
                  {q.answer && (
                    <div className="info" style={{ color: "var(--fg)" }}>
                      <b className="small">답변 · {q.answeredAt ? toSeoulDateTime(q.answeredAt) : ""}</b>
                      <p style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{q.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
