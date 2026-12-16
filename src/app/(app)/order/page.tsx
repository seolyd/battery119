import Link from "next/link";
import { bankAccount } from "@/lib/bank";
import { KnifeWizard } from "@/components/KnifeWizard";
import { OrderWizard } from "@/components/OrderWizard";
import { AppBar, ServiceIcon } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { minPrice, toCatalog } from "@/lib/catalog";
import { formatWon } from "@/lib/domain";
import { KNIFE_DELIVERY_FEE, KNIFE_MIN_SUBTOTAL } from "@/lib/knife";
import { SERVICES_INTRO } from "@/lib/marketing";
import { pickupChoices, VISIT_WINDOW } from "@/lib/schedule";
import { getStore } from "@/lib/store";
import { pickCoupon } from "@/lib/coupon";
import { myCoupons } from "@/lib/couponServer";

export const dynamic = "force-dynamic";

export default async function OrderPage({ searchParams }: { searchParams: Promise<{ kind?: string; service?: string }> }) {
  const { kind, service } = await searchParams;
  // 메뉴 고르기: 청소기 배터리 / 칼갈이
  if (!kind && service !== "battery") return <ServicePicker />;
  const store = getStore();
  // 로그인 없이도 고르고 금액까지 볼 수 있다. 주소가 필요한 단계에서만 가입을 받는다
  const [session, models, closed] = await Promise.all([getSession(), store.listModels({ activeOnly: true }), store.listClosedDates()]);
  const c = session?.customer;
  const coupon = c ? pickCoupon(await myCoupons(c.id)) : null;
  // 저장된 공동현관 비밀번호는 화면으로 보내지 않고, 있는지만 알려 준다
  const profile = c
    ? { dong: c.dong, ho: c.ho, phone: c.phone ?? "", hasDoorCode: !!c.doorCodeEnc, bank: bankAccount(), coupon: coupon?.amount ?? 0 }
    : { dong: "", ho: "", phone: "", hasDoorCode: false, bank: "", coupon: 0, guest: true };

  if (kind === "knife") return <KnifeWizard pickupOptions={pickupChoices(new Date(), closed)} profile={profile} />;

  return (
    <OrderWizard
      catalog={toCatalog(models)}
      initialKind={kind === "cordless" || kind === "robot" ? kind : null}
      pickupOptions={pickupChoices(new Date(), closed)}
      profile={profile}
    />
  );
}

async function ServicePicker() {
  const models = await getStore().listModels({ activeOnly: true });
  const batteryFrom = models.length ? Math.min(...toCatalog(models).map(minPrice)) : 0;
  return (
    <>
      <AppBar title="서비스 신청" back="/" />
      <main className="content">
        <h1 className="h2">무엇을 맡기실까요?</h1>
        <div className="svcs">
          <Link className="svc" href="/order?service=battery">
            <ServiceIcon kind="battery" />
            <span>
              <b className="svc-name">청소기 배터리</b>
              <span className="svc-desc">무선청소기·로봇청소기 배터리 교체</span>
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
              <span className="svc-desc">식칼·과도·가위 · 수거·배송 {formatWon(KNIFE_DELIVERY_FEE)} 별도</span>
              <span className="svc-price">연마 {formatWon(KNIFE_MIN_SUBTOTAL)}부터</span>
            </span>
            <span className="svc-go" aria-hidden="true">
              ›
            </span>
          </Link>
        </div>
        <div className="info">
          파크리오 단지 안에서 수거하고 배송해요. 수거는 월~금, 배송은 월~토 {VISIT_WINDOW}에 해요. {SERVICES_INTRO.soonTitle}.
        </div>
      </main>
    </>
  );
}
