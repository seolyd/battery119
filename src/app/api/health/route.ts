import { NextResponse } from "next/server";
import { isDemoMode, getStore } from "@/lib/store";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

// 상태 확인용. GitHub Actions(keepalive.yml)가 하루에 한 번 호출해서 Supabase 무료 프로젝트가 잠들지 않게 한다.
// 화면에 오류가 날 때 원인을 찾기 쉽도록, 빠진 설정의 "이름"과 DB 점검 결과를 알려 준다. 설정 값은 절대 내보내지 않는다.
const REQUIRED = ["SUPABASE_SERVICE_ROLE_KEY", "SESSION_SECRET", "DOOR_CODE_KEY", "ADMIN_PHONE", "ADMIN_PIN"] as const;

export async function GET() {
  if (isDemoMode()) {
    const models = await getStore().listModels({ activeOnly: true });
    return NextResponse.json({ ok: true, mode: "demo", models: models.length });
  }

  const problems: string[] = [];
  for (const name of REQUIRED) if (!process.env[name]) problems.push(`${name} 설정이 없어요`);
  if ((process.env.SESSION_SECRET ?? "").length > 0 && (process.env.SESSION_SECRET ?? "").length < 32) problems.push("SESSION_SECRET가 32자보다 짧아요");
  const door = process.env.DOOR_CODE_KEY;
  if (door && Buffer.from(door, "base64").length !== 32) problems.push("DOOR_CODE_KEY 형식이 맞지 않아요 (32바이트 base64)");

  let models = 0;
  try {
    models = (await getStore().listModels({ activeOnly: true })).length;
  } catch (e) {
    problems.push(`DB 연결 실패: ${short(e)}`);
  }
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const { error } = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("orders").select("items, delivery_fee").limit(1);
      if (error) problems.push(`칼갈이 DB 변경(0008) 확인 필요: ${error.message}`);
      const r10 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("customers").select("deleted_at").limit(1);
      if (r10.error) problems.push(`계정 삭제 DB 변경(0010) 실행 필요: ${r10.error.message}`);
      const r11 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("market_posts").select("id").limit(1);
      if (r11.error) problems.push(`단지 당근 DB 변경(0011) 실행 필요: ${r11.error.message}`);
      else {
        const r12 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
          .from("market_posts").select("customer_id").limit(1);
        if (r12.error) problems.push(`단지 당근 직접 올리기 DB 변경(0012) 실행 필요: ${r12.error.message}`);
        const r13 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
          .from("market_posts").select("posted_at, checked_at, gone").limit(1);
        if (r13.error) problems.push(`단지 당근 날짜·상태 확인 DB 변경(0013) 실행 필요: ${r13.error.message}`);
      }
      const r14 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("quotes").select("id").limit(1);
      if (r14.error) problems.push(`견적 문의 DB 변경(0014) 실행 필요: ${r14.error.message}`);
      const r15 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("traffic_events").select("id").limit(1);
      if (r15.error) problems.push(`유입 경로 DB 변경(0015) 실행 필요: ${r15.error.message}`);
      const r16 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("coupons").select("id").limit(1);
      const r16b = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("orders").select("discount, coupon_id").limit(1);
      if (r16.error || r16b.error) problems.push(`할인 쿠폰 DB 변경(0016) 실행 필요: ${(r16.error ?? r16b.error)!.message}`);
      const r17 = await createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
        .from("page_views").select("id").limit(1);
      if (r17.error) problems.push(`방문 기록 DB 변경(0017) 실행 필요: ${r17.error.message}`);
    } catch (e) {
      problems.push(`DB 점검 실패: ${short(e)}`);
    }
  }

  const speed = await measureDb();

  const ok = problems.length === 0;
  return NextResponse.json({ ok, mode: "supabase", models, ...speed, problems }, { status: ok ? 200 : 500, headers: { "content-type": "application/json; charset=utf-8" } });
}

// 서버와 DB 사이 속도. DB를 옮기기 전후를 비교하려고 둔다.
// db_ms: 가벼운 조회 3번 각각 걸린 시간(밀리초), db_ms_median: 그 가운데 값. 서울 DB면 150~250, 같은 지역이면 10 안팎.
async function measureDb() {
  const server = process.env.AWS_REGION ?? process.env.VERCEL_REGION ?? "unknown";
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { server };
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const times: number[] = [];
  try {
    for (let i = 0; i < 3; i++) {
      const t = performance.now();
      await db.from("models").select("id").limit(1);
      times.push(Math.round(performance.now() - t));
    }
  } catch {
    return { server };
  }
  const median = [...times].sort((a, b) => a - b)[1];
  return { server, db_ms: times, db_ms_median: median };
}

function short(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  // 혹시 모를 키 노출을 막기 위해 긴 토큰처럼 보이는 문자열은 가린다
  return m.replace(/[A-Za-z0-9_\-.]{40,}/g, "***").slice(0, 200);
}
