import Link from "next/link";
import { BrandLockup } from "@/components/BrandMark";
import { ServiceIcon, StatusBadge } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { minPrice, toCatalog } from "@/lib/catalog";
import { customerStepIndex, customerSteps, formatWon, isActive } from "@/lib/domain";
import { BRAND, CELL_CLAIM, DISCLAIMER, HERO, PARKRIO_OFFICIAL_LOGO, SERVICES_INTRO, TAGLINE } from "@/lib/marketing";
import { KNIFE_DELIVERY_FEE, KNIFE_MIN_PRICE } from "@/lib/knife";
import { formatDay, pickupDateFor, VISIT_WINDOW } from "@/lib/schedule";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const ICON = {
  door: "M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M3 21h18M14 12h.01",
  home: "M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5",
  hand: "M7 11V6a2 2 0 0 1 4 0v5M11 10V5a2 2 0 0 1 4 0v6M15 11V8a2 2 0 0 1 4 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.5 14a1.8 1.8 0 0 1 3-2L7 13",
  won: "M4 7l3 10 3-8 2 0 2 8 3-10M3 11h18M3 14h18",
};

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** "*강조*" 부분을 em으로 감싼다 */
function Emph({ text }: { text: string }) {
  const parts = text.split("*");
  return <>{parts.map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p))}</>;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const session = await getSession();
  const store = getStore();
  const [models, closed, orders] = await Promise.all([
    store.listModels({ activeOnly: true }),
    store.listClosedDates(),
    session ? store.listOrdersByCustomer(session.userId) : Promise.resolve([]),
  ]);
  const catalog = toCatalog(models);
  const active = orders.filter((o) => isActive(o.status));
  const batteryFrom = catalog.length ? Math.min(...catalog.map(minPrice)) : 0;
  const nextPickup = pickupDateFor(new Date(), closed);

  const benefits = [
    {
      icon: ICON.door,
      title: "문 앞 수거 · 문 앞 배송",
      body: "들고 나갈 필요 없어요. 문 앞에 두시면 저녁에 가져가고, 다 되면 다시 문 앞에 가져다 드려요. 공동현관은 저희가 열고 들어가요.",
    },
    {
      icon: ICON.home,
      title: "우리 단지 안에서만 운영해요",
      body: `단지 안만 오가니까 빨라요. 18시 전에 입금하시면 그날 저녁에 가지러 가요. 수거는 월~목, 배송은 월~토 ${VISIT_WINDOW}.`,
    },
    {
      icon: ICON.hand,
      title: "품목마다 전문 업체에 맡겨요",
      body: `배터리는 ${CELL_CLAIM.title}로 리필하고 6~12개월 보증해 드려요. 칼은 연마 전문 업체에 맡겨요.`,
    },
    {
      icon: ICON.won,
      title: "가격을 미리 알려 드려요",
      body: "신청할 때 금액이 바로 나오고, 계좌이체로 결제해요. 작업이 어려우면 먼저 연락드리고, 동의 없이 추가 비용을 받지 않아요.",
    },
  ];

  const steps = [
    { t: "신청·입금", d: "품목을 고르면 가격이 바로 나와요. 계좌이체로 결제해요." },
    { t: "문 앞에 두기", d: "포장해서 문 앞에 두세요. 저녁 7~10시에 가지러 가요." },
    { t: "전문 업체 작업", d: "배터리 교체, 칼 연마를 전문 업체에서 해요. 진행 상황은 알림으로 알려 드려요." },
    { t: "문 앞 배송", d: "다 되면 다시 문 앞까지 가져다 드려요. 집에 안 계셔도 괜찮아요." },
  ];

  return (
    <>
      <header className="brandbar">
        <BrandLockup compact />
        {session ? (
          <Link href="/orders" className="brandbar-link">
            내 신청
          </Link>
        ) : (
          <Link href="/login" className="brandbar-link">
            로그인
          </Link>
        )}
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
                    {o.status === "PAYMENT_PENDING" && o.price ? `${formatWon(o.price)} 입금을 기다리고 있어요` : null}
                    {o.status === "PAID" && o.pickupDate ? `${formatDay(o.pickupDate)} ${VISIT_WINDOW} 수거 예정` : null}
                    {o.status === "DELIVERY_SCHEDULED" && o.deliveryDate ? `${formatDay(o.deliveryDate)} ${VISIT_WINDOW} 배송 예정` : null}
                    {o.status === "REQUESTED" ? `${o.category === "knife" ? "칼을" : "모델을"} 확인하고 견적을 알려 드릴게요` : null}
                  </span>
                </Link>
              );
            })}
          </section>
        )}

        <section className="hero2">
          {PARKRIO_OFFICIAL_LOGO ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={PARKRIO_OFFICIAL_LOGO} alt="" className="parkrio-official" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/brand-logo.svg" alt={BRAND.name} className="hero2-logo" width={104} height={104} />
          )}
          <span className="hero2-eyebrow">{HERO.eyebrow}</span>
          <h1 className="hero2-title">
            {HERO.title[0]}
            <br />
            <Emph text={HERO.title[1]} />
          </h1>
          <p className="hero2-body">{HERO.body}</p>
          <p className="tagline">{TAGLINE}</p>
          <div className="hero2-cta">
            <Link href="#services" className="btn">
              서비스 신청하기
            </Link>
            <Link href="/prices" className="btn ghost">
              가격 보기
            </Link>
          </div>
          <p className="hero2-note">
            다음 수거 {formatDay(nextPickup)} {VISIT_WINDOW} · 18시 전 입금 시 당일 수거
          </p>
        </section>

        <section className="section" id="services">
          <span className="section-eyebrow">서비스 메뉴</span>
          <h2 className="section-title">{SERVICES_INTRO.title}</h2>
          <p className="section-lead">{SERVICES_INTRO.lead}</p>
          <div className="svcs">
            <Link className="svc" href="/order?service=battery">
              <ServiceIcon kind="battery" />
              <span>
                <b className="svc-name">청소기 배터리</b>
                <span className="svc-desc">무선청소기·로봇청소기 배터리 교체 · 6~12개월 보증</span>
                <span className="svc-price">{formatWon(batteryFrom)}부터 · 수거·배송 포함</span>
              </span>
              <span className="svc-go" aria-hidden="true">
                ›
              </span>
            </Link>
            <Link className="svc" href="/order?kind=knife">
              <ServiceIcon kind="knife" />
              <span>
                <b className="svc-name">칼갈이</b>
                <span className="svc-desc">식칼·과도·중식도·가위를 한 번에 · 수거·배송 {formatWon(KNIFE_DELIVERY_FEE)}</span>
                <span className="svc-price">1개 {formatWon(KNIFE_MIN_PRICE)}부터</span>
              </span>
              <span className="svc-go" aria-hidden="true">
                ›
              </span>
            </Link>
            <Link className="svc soon" href="/help">
              <span className="soon-icon" aria-hidden="true">
                +
              </span>
              <span>
                <b className="svc-name">{SERVICES_INTRO.soonTitle}</b>
                <span className="svc-desc">{SERVICES_INTRO.soonBody}</span>
              </span>
            </Link>
          </div>
        </section>

        <section className="section">
          <span className="section-eyebrow">왜 {BRAND.name}인가요</span>
          <h2 className="section-title">우리 아파트만을 위한 수거·배송 서비스</h2>
          <div className="benefits">
            {benefits.map((b) => (
              <div key={b.title} className="benefit">
                <span className="benefit-icon">
                  <Icon d={b.icon} />
                </span>
                <b>{b.title}</b>
                <p>{b.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <span className="section-eyebrow">이렇게 진행돼요</span>
          <h2 className="section-title">신청부터 배송까지 집 밖으로 나갈 일이 없어요</h2>
          <ol className="flow4">
            {steps.map((s) => (
              <li key={s.t}>
                <b>{s.t}</b>
                <span>{s.d}</span>
              </li>
            ))}
          </ol>
          <Link href="#services" className="btn">
            서비스 신청하기
          </Link>
        </section>

        <footer className="landing-foot">
          <BrandLockup compact />
          <Link href="/help" className="small">
            문의하기
          </Link>
          <p>{DISCLAIMER}</p>
        </footer>
      </main>
    </>
  );
}
