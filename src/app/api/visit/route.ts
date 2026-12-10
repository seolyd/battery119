import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { cleanSource, TRAFFIC_COOKIE, TRAFFIC_DAYS } from "@/lib/traffic";

// ?from=daangn 으로 들어온 첫 화면에서 브라우저가 부른다. 출처를 쿠키에 기억하고 방문 1건을 센다.
export async function POST(req: Request) {
  let source: string | null = null;
  try {
    source = cleanSource(((await req.json()) as { from?: unknown }).from);
  } catch {
    /* 잘못된 요청 */
  }
  if (!source) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    await getStore().addTrafficEvent({ source, kind: "visit" });
  } catch (e) {
    console.error("traffic visit failed", e);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(TRAFFIC_COOKIE, source, { maxAge: TRAFFIC_DAYS * 86400, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  return res;
}
