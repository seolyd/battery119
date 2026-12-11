import { NextResponse } from "next/server";
import { cleanRefCode, REF_COOKIE, REF_DAYS } from "@/lib/coupon";

// 친구 초대 링크 (/r/코드). 코드를 쿠키에 기억하고 첫 화면으로 보낸다. 가입할 때 이 코드로 초대 쿠폰을 준다.
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = cleanRefCode((await params).code);
  const res = NextResponse.redirect(new URL("/?from=friend", req.url));
  if (code) res.cookies.set(REF_COOKIE, code, { maxAge: REF_DAYS * 86400, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  return res;
}
