import Link from "next/link";
import { AppBar } from "@/components/ui";
import { brandsOf, minPrice, toCatalog } from "@/lib/catalog";
import { CATEGORY_LABEL, formatWon, type Category } from "@/lib/domain";
import { KNIFE_DELIVERY_FEE, KNIFE_ITEMS, KNIFE_MIN_SUBTOTAL, knifeQuote } from "@/lib/knife";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

// 모델별 가격: 종류 → 제조사 → 그 제조사의 모델 목록 순서로 본다
export default async function Prices({ searchParams }: { searchParams: Promise<{ kind?: string; brand?: string }> }) {
  const sp = await searchParams;
  if (sp.kind === "knife") return <KnifePrices />;
  const kind: Category = sp.kind === "robot" ? "robot" : "cordless";
  const catalog = toCatalog(await getStore().listModels({ activeOnly: true }));
  const brands = brandsOf(catalog, kind);
  const brand = sp.brand && brands.some(([b]) => b === sp.brand) ? sp.brand : null;

  if (brand) {
    const models = catalog
      .filter((m) => m.category === kind && m.brand === brand)
      .sort((x, y) => x.name.localeCompare(y.name, "ko", { numeric: true }));
    return (
      <>
        <AppBar title={`${brand} 가격`} back={`/prices?kind=${kind}`} sub={CATEGORY_LABEL[kind]} />
        <main className="content">
          <p className="lead">수거·배송, 품질검사, 6개월 보증이 포함된 가격이에요. 용량을 고를 수 있는 모델은 가장 낮은 가격을 보여 드려요.</p>
          <div className="list">
            {models.map((m) => (
              <div key={m.id} className="item" style={{ cursor: "default" }}>
                <span className="nm small">
                  {m.name}
                  {m.variants.length > 1 && (
                    <span className="muted" style={{ display: "block", fontSize: 12 }}>
                      {m.variants.join(", ")}
                    </span>
                  )}
                  {m.options.length > 1 && (
                    <span className="muted" style={{ display: "block", fontSize: 12 }}>
                      {m.options.map((o) => `${o.label} ${formatWon(o.price)}`).join(" · ")}
                    </span>
                  )}
                </span>
                <span className="pr">
                  {formatWon(minPrice(m))}
                  {m.options.length > 1 && <small>부터</small>}
                </span>
              </div>
            ))}
          </div>
          <Link href={`/order?kind=${kind}`} className="btn">
            {brand} 배터리 교체 신청하기
          </Link>
        </main>
      </>
    );
  }

  return (
    <>
      <AppBar title="가격 보기" back="/" />
      <main className="content">
        <KindTabs current={kind} />
        <h1 className="h2">제조사를 골라 주세요</h1>
        <div className="brands">
          {brands.map(([b, n]) => {
            const from = Math.min(...catalog.filter((m) => m.category === kind && m.brand === b).map(minPrice));
            return (
              <Link key={b} href={`/prices?kind=${kind}&brand=${encodeURIComponent(b)}`} style={{ textDecoration: "none" }}>
                <b>{b}</b>
                <span>
                  {n}개 모델 · {formatWon(from)}부터
                </span>
              </Link>
            );
          })}
        </div>
      </main>
    </>
  );
}

/** 위: 청소기 | 칼갈이 큰 메뉴. 청소기를 고르면 아래에 무선청소기 | 로봇청소기 */
function KindTabs({ current }: { current: "cordless" | "robot" | "knife" }) {
  const vacuum = current !== "knife";
  return (
    <>
      <nav className="seg" aria-label="서비스 종류">
        <Link href="/prices?kind=cordless" aria-current={vacuum ? "true" : undefined}>
          청소기 배터리
        </Link>
        <Link href="/prices?kind=knife" aria-current={!vacuum ? "true" : undefined}>
          칼갈이
        </Link>
      </nav>
      {vacuum && (
        <nav className="filters" aria-label="청소기 종류">
          {(["cordless", "robot"] as const).map((c) => (
            <Link key={c} href={`/prices?kind=${c}`} aria-current={c === current ? "true" : undefined}>
              {CATEGORY_LABEL[c]}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

function KnifePrices() {
  const examples: { label: string; qty: Record<string, number> }[] = [
    { label: "소형칼 1개", qty: { small: 1 } },
    { label: "소형칼 6개", qty: { small: 6 } },
    { label: "소형칼 7개", qty: { small: 7 } },
    { label: "중형칼 3개 + 가위 2개", qty: { medium: 3, scissors: 2 } },
  ];
  const rows = examples.map((e) => ({ ...e, q: knifeQuote(e.qty) }));
  return (
    <>
      <AppBar title="가격 보기" back="/" />
      <main className="content">
        <KindTabs current="knife" />
        <h1 className="h2">칼갈이 가격</h1>
        <div className="card accent">
          <b>
            연마 최소 금액 {formatWon(KNIFE_MIN_SUBTOTAL)} + 수거·배송 {formatWon(KNIFE_DELIVERY_FEE)}
          </b>
          <span className="small muted">
            1개만 맡겨도 연마 금액은 {formatWon(KNIFE_MIN_SUBTOTAL)}이에요. 아래 개당 가격을 더한 금액이 {formatWon(KNIFE_MIN_SUBTOTAL)}을 넘으면 더한 금액을 받아요. 수거·배송비는 몇 개를 맡기든 한 번만 받아요.
          </span>
        </div>
        <div className="label">개당 가격</div>
        <div className="list">
          {KNIFE_ITEMS.map((it) => (
            <div key={it.code} className="item" style={{ cursor: "default" }}>
              <span className="nm">
                {it.label}
                <span className="muted" style={{ display: "block", fontSize: 12 }}>
                  {it.hint}
                </span>
              </span>
              <span className="pr">
                {formatWon(it.price)}
                {it.quote && <small>부터</small>}
              </span>
            </div>
          ))}
          <div className="item" style={{ cursor: "default" }}>
            <span className="nm">수거·배송 (주문 1건)</span>
            <span className="pr">{formatWon(KNIFE_DELIVERY_FEE)}</span>
          </div>
        </div>
        <div className="label">이렇게 계산돼요</div>
        <div className="bill">
          {rows.map((e) => (
            <div key={e.label}>
              <span>
                {e.label}
                <span className="muted small" style={{ display: "block" }}>
                  연마 {formatWon(e.q.subtotal)}
                  {e.q.minTopUp > 0 ? " (최소 금액)" : ""} + 수거·배송 {formatWon(e.q.deliveryFee)}
                </span>
              </span>
              <b style={{ whiteSpace: "nowrap" }}>{formatWon(e.q.total)}</b>
            </div>
          ))}
        </div>
        <p className="small muted">이가 빠지거나 녹슨 칼처럼 기본 연마로 어려우면 작업 전에 추가 금액을 먼저 알려 드리고, 동의하실 때만 작업해요.</p>
        <Link href="/order?kind=knife" className="btn">
          칼갈이 신청하기
        </Link>
      </main>
    </>
  );
}
