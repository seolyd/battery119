"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const KEY = "ourdanji-vid";

function visitorId(): string {
  try {
    const have = localStorage.getItem(KEY);
    if (have && /^[a-zA-Z0-9]{8,32}$/.test(have)) return have;
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join("");
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return "anon" + Math.random().toString(36).slice(2, 14).replace(/[^a-z0-9]/g, "");
  }
}

/** 화면이 바뀔 때마다 방문 기록을 한 번 보낸다 (주소만, 개인 정보 없음) */
export function PageViewBeacon() {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (!path) return;
    const ref = first.current ? document.referrer : "";
    first.current = false;
    const app = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    const body = JSON.stringify({ path, vid: visitorId(), ref, app });
    fetch("/api/pv", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
