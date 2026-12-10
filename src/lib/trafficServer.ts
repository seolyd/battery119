import "server-only";
import { cookies } from "next/headers";
import { getStore } from "@/lib/store";
import { cleanSource, TRAFFIC_COOKIE, type TrafficKind } from "./traffic";

/** 이 브라우저가 기억하는 출처로 한 건 센다. 출처가 없거나 실패해도 아무 일 없다 */
export async function countFromCookie(kind: Exclude<TrafficKind, "visit">): Promise<void> {
  try {
    const source = cleanSource((await cookies()).get(TRAFFIC_COOKIE)?.value);
    if (source) await getStore().addTrafficEvent({ source, kind });
  } catch (e) {
    console.error("traffic count failed", kind, e);
  }
}
