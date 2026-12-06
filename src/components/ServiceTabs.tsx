"use client";

import Link from "next/link";
import { useState } from "react";

// 첫 화면 '서비스' 구역: 청소기 배터리 | 칼갈이 를 눌러 바꿔 본다.
export interface ServiceTab {
  key: "battery" | "knife";
  label: string;
  lead: string;
  items: { icon: string; name: string }[];
  checks: string[];
  priceHref: string;
  orderHref: string;
}

export function ServiceTabs({ tabs }: { tabs: ServiceTab[] }) {
  const [cur, setCur] = useState(tabs[0].key);
  const t = tabs.find((x) => x.key === cur) ?? tabs[0];
  return (
    <div className="svc-tabs">
      <div className="pill-seg" role="tablist">
        {tabs.map((x) => (
          <button key={x.key} type="button" role="tab" aria-selected={x.key === cur} onClick={() => setCur(x.key)}>
            {x.label}
          </button>
        ))}
      </div>
      <p className="center-lead">{t.lead}</p>
      <ul className="icon-grid">
        {t.items.map((i) => (
          <li key={i.name}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={i.icon} />
            </svg>
            <span>{i.name}</span>
          </li>
        ))}
      </ul>
      <hr className="rule" />
      <ul className="checks">
        {t.checks.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="svc-tabs-btns">
        <Link href={t.priceHref} className="chip-btn">
          가격 자세히 보기 ›
        </Link>
        <Link href={t.orderHref} className="btn">
          {t.label} 신청하기
        </Link>
      </div>
    </div>
  );
}
