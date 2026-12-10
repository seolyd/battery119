"use client";

import { useEffect } from "react";

/** 주소에 ?from=출처 가 있으면 서버에 한 번 알린다 (같은 출처는 하루 한 번만) */
export function TrafficBeacon() {
  useEffect(() => {
    const from = new URLSearchParams(location.search).get("from");
    if (!from || !/^[a-z0-9_-]{1,30}$/i.test(from)) return;
    const key = `ourdanji-from-${from.toLowerCase()}`;
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch {
      /* 저장소를 못 쓰면 그냥 보낸다 */
    }
    fetch("/api/visit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ from }), keepalive: true }).catch(() => {});
  }, []);
  return null;
}
