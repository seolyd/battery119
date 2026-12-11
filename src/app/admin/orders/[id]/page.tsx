import { samePhone } from "@/lib/accounts";
import { payAmount } from "@/lib/coupon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminOrderActions, DoorCode, ResetPin } from "@/components/AdminOrderActions";
import { SmsCard } from "@/components/SmsCard";
import { shortLink } from "@/lib/notify";
import { kakaoChannelUrl } from "@/lib/kakao";
import { smsDraft } from "@/lib/sms";
import { StatusBadge, toSeoulDateTime } from "@/components/ui";
import { ADMIN_TRANSITIONS, CATEGORY_LABEL, formatWon, STATUS_LABEL, PAYMENT_REPORT_NOTE } from "@/lib/domain";
import { formatDay, nextDeliveryDate } from "@/lib/schedule";
import { TEMPLATES } from "@/lib/notify/templates";
import { getStore } from "@/lib/store";
import { knifeTopUp } from "@/lib/knife";

export const dynamic = "force-dynamic";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = getStore();
  // 주문 id만으로 알 수 있는 것은 한꺼번에, 고객 정보는 그다음에 묻는다 (DB 왕복 2번)
  const [order, events, inspection, partners, closed, notes] = await Promise.all([
    store.getOrder(id),
    store.listEvents(id),
    store.getInspection(id),
    store.listPartners(),
    store.listClosedDates(),
    store.listNotifications({ orderId: id }),
  ]);
  if (!order) notFound();
  const [customer, pushSubs, family] = await Promise.all([
    store.getCustomer(order.customerId),
    store.listPushSubscriptions({ customerId: order.customerId }),
    store.listCustomersByUnit(order.dong, order.ho),
  ]);
  const pushDevices = pushSubs.length;
  const sms = smsDraft(order, events);
  // 이 상태 알림을 웹 푸시로 이미 보냈는지
  const pushedNow = sms ? notes.some((n) => n.channel === "push" && n.event === sms.event && n.status === "sent") : false;
  const partner = partners.find((p) => p.id === order.partnerId);
  const pay = payAmount(order);
  const margin = pay != null && order.partnerCost != null ? pay - order.partnerCost : null;

  return (
    <>
      <div className="row" style={{ flexWrap: "wrap" }}>
        <div>
          <Link href="/admin/orders" className="small muted">
            ‹ 주문 목록
          </Link>
          <h1 className="h2 mono">{order.orderNo}</h1>
        </div>
        <StatusBadge status={order.status} kind={order.category} admin />
      </div>

      {order.status === "PAYMENT_PENDING" && events.some((e) => e.note === PAYMENT_REPORT_NOTE) && (
        <div className="alert ok">
          <b>고객이 입금 완료를 눌렀어요.</b> 통장에서 입금을 확인한 뒤 아래에서 &lsquo;입금 확인&rsquo;으로 바꿔 주세요.
        </div>
      )}

      {sms && (
        <SmsCard
          key={sms.event /* 상태가 바뀌면 새 문구로 다시 채운다 */}
          orderId={order.id}
          event={sms.event}
          eventName={TEMPLATES[sms.event].name}
          phone={sms.phone}
          unit={`${order.dong}동 ${order.ho}호${customer?.name ? ` ${customer.name}` : ""}`}
          family={family.length}
          text={sms.text}
          kakao={{ configured: !!kakaoChannelUrl(), linked: !!customer?.kakaoLinkedAt }}
          pushNote={
            pushedNow
              ? "웹 푸시로 이미 보냈어요. 따로 보내지 않아도 돼요."
              : pushDevices
                ? `고객이 알림을 켠 기기 ${pushDevices}대`
                : customer?.kakaoLinkedAt
                  ? "고객이 알림을 켜지 않았어요. 카톡으로 알려 주세요."
                  : "고객이 알림을 켜지 않았어요. 문자로 알려 주세요."
          }
        />
      )}

      <div className="cols">
        <section className="panel">
          <h2>제품</h2>
          <div className="body">
            <dl className="kv">
              <dt>종류</dt>
              <dd>{CATEGORY_LABEL[order.category]}</dd>
              {order.category === "knife" ? (
                <>
                  <dt>품목</dt>
                  <dd>
                    {order.items.map((i) => (
                      <div key={i.code}>
                        {i.label} {i.qty}개 × {formatWon(i.unitPrice)}
                        {i.quote && <span className="badge warn" style={{ marginLeft: 6 }}>실물 견적</span>}
                      </div>
                    ))}
                  </dd>
                  {knifeTopUp(order) > 0 && (
                    <>
                      <dt>최소 금액 맞춤</dt>
                      <dd className="mono">+{formatWon(knifeTopUp(order))}</dd>
                    </>
                  )}
                  <dt>수거·배송비</dt>
                  <dd className="mono">{formatWon(order.deliveryFee)}</dd>
                  <dt>칼 상태</dt>
                  <dd>{order.symptoms.length ? order.symptoms.join(", ") : "-"}</dd>
                </>
              ) : (
                <>
                  <dt>제조사</dt>
                  <dd>{order.brand}</dd>
                  <dt>모델</dt>
                  <dd>
                    {order.modelName}
                    {!order.modelId && <span className="badge warn" style={{ marginLeft: 6 }}>목록 밖</span>}
                  </dd>
                  {order.optionLabel && (
                    <>
                      <dt>용량</dt>
                      <dd>{order.optionLabel}</dd>
                    </>
                  )}
                  <dt>증상</dt>
                  <dd>{order.symptoms.join(", ")}</dd>
                  <dt>사용 기간</dt>
                  <dd>{order.usageAge ?? "-"}</dd>
                </>
              )}
              <dt>고객 메모</dt>
              <dd>{order.memo ?? "-"}</dd>
            </dl>
          </div>
        </section>

        <section className="panel">
          <h2>고객·방문</h2>
          <div className="body">
            <dl className="kv">
              <dt>이름</dt>
              <dd>{customer?.name ?? "-"}</dd>
              <dt>주소</dt>
              <dd>
                파크리오 {order.dong}동 {order.ho}호
              </dd>
              <dt>연락처</dt>
              <dd className="mono">
                {order.phone}
                {customer?.phone && !samePhone(customer.phone, order.phone) && (
                  <span className="small" style={{ color: "var(--danger)", display: "block" }}>
                    지금 계정 번호는 {customer.phone}예요. 보내기 전에 확인하세요.
                  </span>
                )}
                {family.length > 1 && (
                  <span className="small muted" style={{ display: "block" }}>
                    이 집 회원 {family.length}명 · 번호로 구분해요
                  </span>
                )}
              </dd>
              <dt>공동현관</dt>
              <dd>
                <DoorCode customerId={order.customerId} />
              </dd>
              <dt>수거일</dt>
              <dd>{order.pickupDate ? formatDay(order.pickupDate) : "-"}</dd>
              <dt>배송일</dt>
              <dd>{order.deliveryDate ? formatDay(order.deliveryDate) : "-"}</dd>
              <dt>고객 링크</dt>
              <dd>
                <a href={shortLink(order)} target="_blank" rel="noopener noreferrer" className="mono small">
                  {shortLink(order).replace(/^https?:\/\//, "")}
                </a>
              </dd>
              <dt>포장 동의</dt>
              <dd>{toSeoulDateTime(order.packagingAgreedAt)}</dd>
            </dl>
            <ResetPin customerId={order.customerId} />
          </div>
        </section>

        <section className="panel">
          <h2>금액·업체</h2>
          <div className="body">
            <dl className="kv">
              <dt>고객 결제</dt>
              <dd className="mono">
                {pay != null ? formatWon(pay) : "견적 전"}
                {order.discount > 0 && <span className="small muted"> (정가 {order.price != null ? formatWon(order.price) : "견적 전"} · 쿠폰 -{formatWon(order.discount)})</span>}
              </dd>
              <dt>업체 원가</dt>
              <dd className="mono">{order.partnerCost != null ? formatWon(order.partnerCost) : "-"}</dd>
              <dt>차액</dt>
              <dd className="mono">{margin != null ? formatWon(margin) : "-"}</dd>
              <dt>협력업체</dt>
              <dd>{partner ? `${partner.name} (${partner.region})` : "-"}</dd>
              <dt>입금</dt>
              <dd>{order.paidAt ? `${toSeoulDateTime(order.paidAt)}${order.depositorName ? ` · ${order.depositorName}` : ""}` : "-"}</dd>
              <dt>환불</dt>
              <dd>{order.refunded ? "환불함" : "-"}</dd>
            </dl>
          </div>
        </section>

        <section className="panel">
          <h2>다음 단계</h2>
          <div className="body">
            <AdminOrderActions
              order={order}
              next={ADMIN_TRANSITIONS[order.status]}
              partners={partners}
              inspection={inspection}
              defaultDelivery={nextDeliveryDate(new Date(), closed)}
            />
          </div>
        </section>

        <section className="panel">
          <h2>
            알림 발송 <span className="small muted">웹 푸시·운영자 문자</span>
          </h2>
          <div className="body">
            {notes.length ? (
              <ul className="events">
                {notes.map((n) => (
                  <li key={n.id}>
                    <time>{toSeoulDateTime(n.createdAt)}</time>
                    <span>
                      <b>{TEMPLATES[n.event]?.name ?? n.event}</b>{" "}
                      <span className="small muted">{n.channel === "push" ? "웹 푸시" : n.channel === "sms_manual" ? "운영자 문자" : n.channel === "kakao_manual" ? "카톡 채널" : "알림톡"}</span>{" "}
                      <span className={`badge ${n.status === "sent" || n.status === "manual" ? "ok" : n.status === "failed" ? "warn" : "mute"}`}>
                        {n.status === "sent" ? "보냄" : n.status === "manual" ? (n.channel === "kakao_manual" ? "문구 복사" : "문자 앱 열림") : n.status === "failed" ? "실패" : "안 보냄"}
                      </span>
                      <span className="muted">
                        {" "}
                        · {n.toMasked}
                        {n.detail ? ` · ${n.detail}` : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <span className="small muted">보낸 알림이 없어요.</span>
            )}
          </div>
        </section>

        <section className="panel">
          <h2>기록</h2>
          <div className="body">
            <ul className="events">
              {events.map((e) => (
                <li key={e.id}>
                  <time>{toSeoulDateTime(e.createdAt)}</time>
                  <span>
                    {e.from ? `${STATUS_LABEL[e.from]} → ` : ""}
                    <b>{STATUS_LABEL[e.to]}</b>
                    <span className="muted"> · {e.actor === "customer" ? "고객" : e.actor === "admin" ? "운영자" : "시스템"}</span>
                    {e.note && <span className="muted"> · {e.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
