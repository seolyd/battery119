import { NextResponse } from "next/server";
import { isAdmin, sessionCustomerId } from "@/lib/auth";
import { cleanVid, deviceOf, isBot, normalizePath, refHost } from "@/lib/pageviews";
import { getStore } from "@/lib/store";

// 화면을 열 때마다 브라우저가 부른다 (방문 기록). 실패해도 화면에는 영향이 없다.
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return new NextResponse(null, { status: 204 });
  let body: { path?: unknown; vid?: unknown; ref?: unknown; app?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const path = normalizePath(body.path);
  const vid = cleanVid(body.vid);
  if (!path || !vid) return new NextResponse(null, { status: 400 });
  // 운영자가 고객 화면을 둘러본 건 세지 않는다
  if (await isAdmin()) return new NextResponse(null, { status: 204 });
  try {
    await getStore().addPageView({
      path,
      vid,
      ref: refHost(body.ref, new URL(req.url).host),
      device: deviceOf(ua, body.app === true),
      member: !!(await sessionCustomerId()),
    });
  } catch (e) {
    console.error("page view failed", e);
  }
  return new NextResponse(null, { status: 204 });
}
