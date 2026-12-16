import { COUPON_AMOUNT, payAmount } from "@/lib/coupon";
import Link from "next/link";
import { BrandLockup } from "@/components/BrandMark";
import { KakaoChannelBox } from "@/components/KakaoChannel";
import { ServiceTabs } from "@/components/ServiceTabs";
import { MeLink, StatusBadge } from "@/components/ui";
import { getSession, sessionCustomerId } from "@/lib/auth";
import { CouponReminder, SignupPromo } from "@/components/SignupPromo";
import { invitedByCookie, myCoupons } from "@/lib/couponServer";
import { minPrice, toCatalog } from "@/lib/catalog";
import { customerStepIndex, customerSteps, formatWon, isActive } from "@/lib/domain";
import { ABOUT, BRAND, DISCLAIMER, HERO, SERVICES_INTRO } from "@/lib/marketing";
import { KNIFE_DELIVERY_FEE, KNIFE_ITEMS, KNIFE_MIN_SUBTOTAL } from "@/lib/knife";
import { formatDay, pickupChoices, VISIT_WINDOW } from "@/lib/schedule";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const ICON = {
  // 서비스 아이콘 (선으로 그린다)
  stick: "M15 3l-5 13M8 16h5l1 5H7zM15 3h3",
  robot: "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM8 10h8M12 14h.01",
  shield: "M12 3l7 3v5c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V6zM9 12l2 2 4-4",
  knife: "M4 20L17 6c2 2 2.5 5 0 7.5L8 21zM8 21l-2 2",
  scissors: "M6 6a3 3 0 1 0 0 .01M6 18a3 3 0 1 0 0 .01M8.5 7.5L20 18M8.5 16.5L20 6",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6",
  // 믿고 맡기는 이유
  battery: "M7 7h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM10 4h4M12 10l-2 3h4l-2 3",
  tool: "M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-2-2z",
  home: "M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5",
  won: "M4 7l3 10 3-8 2 0 2 8 3-10M3 11h18M3 14h18",
};

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** 첫 화면 그림: 문 앞에 놓인 상자와 배터리 */
function HeroArt() {
  return (
    <div className="hero3-art" aria-hidden="true">
      <svg viewBox="0 0 320 210">
        <ellipse cx="160" cy="198" rx="140" ry="9" fill="var(--art-shadow)" />
        <rect x="118" y="14" width="104" height="184" rx="10" fill="var(--art-door)" />
        <rect x="130" y="28" width="80" height="70" rx="6" fill="var(--art-door-2)" />
        <rect x="130" y="108" width="80" height="78" rx="6" fill="var(--art-door-2)" />
        <circle cx="200" cy="104" r="5" fill="var(--accent)" />
        <rect x="62" y="132" width="80" height="64" rx="6" fill="#f4b46f" />
        <rect x="62" y="132" width="80" height="16" rx="6" fill="#e99a4c" />
        <rect x="95" y="132" width="14" height="64" fill="#fbe3c2" />
        <rect x="236" y="150" width="40" height="46" rx="8" fill="#3fae5f" />
        <rect x="248" y="143" width="16" height="9" rx="3" fill="#2c8f48" />
        <path d="M259 158l-8 12h6l-3 11 10-14h-6z" fill="#fff" />
      </svg>
      <span className="art-pill p1">
        <i style={{ background: "#3fae5f" }} />
        문 앞 수거
      </span>
      <span className="art-pill p2">
        <i style={{ background: "var(--accent)" }} />
        문 앞 배송
      </span>
    </div>
  );
}

const knifePrice = (code: string) => KNIFE_ITEMS.find((i) => i.code === code)?.price ?? 0;

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const store = getStore();
  const uid = await sessionCustomerId();
  // 로그인 확인과 주문 조회를 동시에 해서 DB 왕복을 한 번으로 줄인다
  const [session, models, closed, myOrders, coupons, invited] = await Promise.all([
    getSession(),
    store.listModels({ activeOnly: true }),
    store.listClosedDates(),
    uid ? store.listOrdersByCustomer(uid) : Promise.resolve([]),
    uid ? myCoupons(uid) : Promise.resolve([]),
    uid ? Promise.resolve(false) : invitedByCookie(),
  ]);
  const orders = session && session.userId === uid ? myOrders : [];
  const catalog = toCatalog(models);
  const active = orders.filter((o) => isActive(o.status));
  const batteryFrom = catalog.length ? Math.min(...catalog.map(minPrice)) : 0;
  const nextPickup = pickupChoices(new Date(), closed)[0];

  const trust = [
    { icon: ICON.battery, color: "#3fae5f", title: "국내산 배터리로 리필하고 6개월 보증해요", body: "같은 증상이 다시 생기면 무상으로 점검해요." },
    { icon: ICON.tool, color: "var(--accent)", title: "칼은 연마 가공 전문 업체에 맡겨요", body: "" },
    { icon: ICON.home, color: "#4a8df6", title: "우리 단지 안에서만 운영해요", body: "공동현관은 저희가 열고 들어가요." },
    { icon: ICON.won, color: "#e0a321", title: "금액은 신청할 때 미리 알려 드려요", body: "동의 없이 추가 비용을 받지 않아요." },
  ];

  return (
    <>
      <header className="brandbar">
        <BrandLockup compact />
        <span className="brandbar-right">
          {session ? (
            <Link href="/orders" className="brandbar-link">
              내 신청
            </Link>
          ) : (
            <Link href="/login" className="brandbar-link">
              로그인
            </Link>
          )}
          <MeLink />
        </span>
      </header>

      <main className="landing">
        {error === "admin" && (
          <div className="alert err">
            <b>관리자만 볼 수 있는 화면이에요.</b>
          </div>
        )}

        {active.length > 0 && (
          <section className="stack" aria-label="진행 중인 신청">
            {active.map((o) => {
              const pct = ((customerStepIndex(o.status) + 1) / customerSteps(o.category).length) * 100;
              return (
                <Link key={o.id} href={`/orders/${o.id}`} className="card" style={{ textDecoration: "none" }}>
                  <div className="row">
                    <b style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {o.category === "knife" ? "칼갈이" : o.brand} {o.modelName}
                    </b>
                    <StatusBadge status={o.status} kind={o.category} />
                  </div>
                  <div className="progress">
                    <i style={{ width: `${pct}%` }} />
                  </div>
                  <span className="small muted">
                    {o.status === "PAYMENT_PENDING" && o.price ? `${formatWon(payAmount(o)!)} 입금을 기다리고 있어요` : null}
                    {o.status === "PAID" && o.pickupDate ? `${formatDay(o.pickupDate)} ${VISIT_WINDOW} 수거 예정` : null}
                    {o.status === "DELIVERY_SCHEDULED" && o.deliveryDate ? `${formatDay(o.deliveryDate)} ${VISIT_WINDOW} 배송 예정` : null}
                    {o.status === "REQUESTED" ? `${o.category === "knife" ? "칼을" : "모델을"} 확인하고 견적을 알려 드릴게요` : null}
                  </span>
                </Link>
              );
            })}
          </section>
        )}

        <section className="hero3">
          <p className="hero3-eyebrow">
            <span className="hero3-place">{HERO.eyebrow.place}</span>
            <span>{HERO.eyebrow.text}</span>
          </p>
          <h1 className="hero3-title">
            <span className="hero3-green">{HERO.title[0]}</span>
            <br />
            {HERO.title[1]}
          </h1>
          <p className="hero3-sub">{HERO.sub}</p>
          <HeroArt />
          <div className="quick2">
            <Link href="/prices" className="quick">
              <b>
                무선 청소기 <span aria-hidden="true">›</span>
              </b>
              <span>배터리 {formatWon(batteryFrom)}~</span>
            </Link>
            <Link href="/prices?kind=knife" className="quick">
              <b>
                칼갈이 <span aria-hidden="true">›</span>
              </b>
              <span>연마 {formatWon(KNIFE_MIN_SUBTOTAL)}~</span>
            </Link>
          </div>
          {session ? <CouponReminder coupons={session.userId === uid ? coupons : []} /> : <SignupPromo invited={invited} />}
        </section>

        <section className="block center">
          <h2 className="block-title">{BRAND.name}란?</h2>
          <p className="center-lead">
            {ABOUT.lead.map((l) => (
              <span key={l} style={{ display: "block" }}>
                {l}
              </span>
            ))}
          </p>
          <ul className="about2">
            {ABOUT.items.map((i, n) => (
              <li key={i.name}>
                <span className="about2-no">{n + 1}</span>
                <b>{i.name}</b>
                <span>{i.body}</span>
              </li>
            ))}
          </ul>
          <div className="about-notice">
            {ABOUT.notice.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <p className="hero3-note">
            가장 빠른 수거 {formatDay(nextPickup)} {VISIT_WINDOW} · 신청할 때 날짜를 골라요
          </p>
        </section>

        <section className="block center" id="services">
          <h2 className="block-title">맡길 수 있는 것</h2>
          <ServiceTabs
            tabs={[
              {
                key: "battery",
                label: "청소기 배터리",
                lead: `무선·로봇청소기 배터리를 리필해 드려요.\n${formatWon(batteryFrom)}부터, 수거·배송비 포함이에요.`,
                items: [
                  { icon: ICON.stick, name: "무선청소기" },
                  { icon: ICON.robot, name: "로봇청소기" },
                  { icon: ICON.shield, name: "6개월 보증" },
                ],
                checks: ["국내산 배터리로 리필해요", "교체 후 6개월 동안 보증해요", "작업이 어려우면 먼저 연락드려요"],
                priceHref: "/prices",
                orderHref: "/order?service=battery",
              },
              {
                key: "knife",
                label: "칼갈이",
                lead: `연마 가공 전문 업체에 맡겨 드려요.\n연마 ${formatWon(KNIFE_MIN_SUBTOTAL)}부터, 수거·배송 ${formatWon(KNIFE_DELIVERY_FEE)} 별도예요.`,
                items: [
                  { icon: ICON.knife, name: "식칼" },
                  { icon: ICON.scissors, name: "가위" },
                  { icon: ICON.spark, name: "과도·소형칼" },
                ],
                checks: [`소형칼 ${formatWon(knifePrice("small"))}, 가위 ${formatWon(knifePrice("scissors"))}부터 시작해요`, `최소 구매 비용은 ${formatWon(KNIFE_MIN_SUBTOTAL)}부터예요`, "다 되면 문 앞에 가져다 드려요"],
                priceHref: "/prices?kind=knife",
                orderHref: "/order?kind=knife",
              },
            ]}
          />
        </section>

        <section className="block">
          <span className="tag-pill">이용과정</span>
          <h2 className="block-title center-text">
            신청부터 배송까지
            <br />
            앱에서 확인해요
          </h2>
          <ol className="steps4">
            <li>
              <b>신청하고 입금하기</b>
              <span>맡길 물건을 고르면 금액이 바로 나와요. 입금한 뒤 &lsquo;입금 완료&rsquo;를 눌러 주세요.</span>
            </li>
            <li>
              <b>문 앞에 두기</b>
              <span>수거일 문 앞에 두시면 저녁 {VISIT_WINDOW}에 저희가 가져가요.</span>
            </li>
            <li>
              <b>전문 업체에서 작업</b>
              <span>배터리는 리필, 칼은 연마해요. 진행 상황은 앱과 알림으로 알려 드려요.</span>
            </li>
            <li>
              <b>문 앞 배송</b>
              <span>다 되면 약속한 날 저녁에 문 앞에 가져다 드려요.</span>
            </li>
          </ol>
        </section>

        <section className="block">
          <h2 className="block-title center-text">
            믿고 맡길 수 있게
            <br />
            이렇게 해요
          </h2>
          <div className="trust">
            {trust.map((t) => (
              <div key={t.title} className="trust-item">
                <span className="trust-icon" style={{ color: t.color }}>
                  <Icon d={t.icon} />
                </span>
                <span className="trust-text">
                  <b>{t.title}</b>
                  {t.body && <small>{t.body}</small>}
                </span>
              </div>
            ))}
          </div>
          <Link className="soon2" href="/help?topic=items">
            <b>{SERVICES_INTRO.soonTitle} ›</b>
            <span>{SERVICES_INTRO.soonBody}</span>
          </Link>
        </section>

        <KakaoChannelBox />

        <footer className="landing-foot">
          <BrandLockup compact />
          <Link href="/help" className="small">
            문의하기
          </Link>
          <p>{DISCLAIMER}</p>
        </footer>

        <div className="sticky-cta">
          <Link href="/order" className="btn">
            {session ? "신청하기" : "가격 보고 신청하기"}
          </Link>
          {!session && <span className="sticky-note">가입 없이 금액까지 볼 수 있어요 · 가입하면 {formatWon(COUPON_AMOUNT)} 할인</span>}
        </div>
      </main>
    </>
  );
}
