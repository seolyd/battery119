"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICON = {
  today: "M4 5h16v15H4zM4 9h16M9 3v4M15 3v4",
  orders: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  inquiries: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5",
  models: "M7 3h10v18H7zM10 3V1.5h4V3M10 9h4M10 13h4",
  quotes: "M9 3h6v3H9zM8 4.5H5V21h14V4.5h-3M8.5 11h7M8.5 15h4",
  market: "M14.5 9.5 5 19M14.5 9.5c1.5 1.5 1.7 4 .3 5.4L8.5 21.2 2.8 15.5l6.3-6.3c1.4-1.4 3.9-1.2 5.4.3zM15 9c0-2.5 1-4.5 3-6M15 9c2.5 0 4.5-1 6-3",
  members: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.5a6.5 6.5 0 0 1 3 5.5",
  setup: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
};

/** 운영자 앱 아래 메뉴. 처리할 일이 있으면 숫자를 붙인다 */
export function AdminNav({ openInquiries = 0, waiting = 0, openQuotes = 0 }: { openInquiries?: number; waiting?: number; openQuotes?: number }) {
  const LINKS = [
    { href: "/admin", label: "오늘", d: ICON.today, n: 0 },
    { href: "/admin/orders", label: "주문", d: ICON.orders, n: waiting },
    { href: "/admin/inquiries", label: "문의", d: ICON.inquiries, n: openInquiries },
    { href: "/admin/quotes", label: "견적", d: ICON.quotes, n: openQuotes },
    { href: "/admin/customers", label: "회원", d: ICON.members, n: 0 },
    { href: "/admin/models", label: "가격", d: ICON.models, n: 0 },
    { href: "/admin/market", label: "당근", d: ICON.market, n: 0 },
    { href: "/admin/setup", label: "설정", d: ICON.setup, n: 0 },
  ];
  const path = usePathname();
  return (
    <nav className="tabbar admin-tabbar" aria-label="관리자 메뉴">
      {LINKS.map((l) => {
        const on = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}>
            <span className="tab-ico">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={l.d} />
              </svg>
              {l.n > 0 && <span className="tab-badge">{l.n > 99 ? "99+" : l.n}</span>}
            </span>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
