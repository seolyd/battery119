"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "홈", d: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
  { href: "/order", label: "서비스 신청", d: "M12 5v14M5 12h14" },
  { href: "/quote", label: "견적 문의", d: "M9 3h6v3H9zM8 4.5H5V21h14V4.5h-3M8.5 11h7M8.5 15h4" },
  { href: "/market", label: "단지 당근", d: "M14.5 9.5 5 19M14.5 9.5c1.5 1.5 1.7 4 .3 5.4L8.5 21.2 2.8 15.5l6.3-6.3c1.4-1.4 3.9-1.2 5.4.3zM15 9c0-2.5 1-4.5 3-6M15 9c2.5 0 4.5-1 6-3M15 9c1-1.5 2.6-2.4 4.5-2.5" },
  { href: "/help", label: "문의하기", d: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5" },
];

export function TabBar() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  return (
    <nav className="tabbar" aria-label="주요 메뉴">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={t.d} />
          </svg>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
