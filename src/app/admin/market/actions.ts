"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { checkDaangn, extractDaangnUrl, fetchDaangnMeta, isMarketStatus, metaPatch, type MarketPost, type MarketPostPatch } from "@/lib/market";
import { getStore } from "@/lib/store";

const text = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);
const price = (v: FormDataEntryValue | null): number | null => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  if (/나눔/.test(s)) return 0;
  const d = s.replace(/[^\d]/g, "");
  return d ? Math.min(Number(d), 2_000_000_000) : null;
};
const https = (v: string) => (/^https:\/\/\S+$/.test(v) ? v : null);

function done() {
  revalidatePath("/admin/market");
  revalidatePath("/market");
}

/** 공유 문구째로 붙여 넣어도 된다. 당근에서 제목·사진·가격을 읽어 채운다 */
export async function addMarketPost(formData: FormData) {
  await requireAdmin();
  const url = extractDaangnUrl(String(formData.get("link") ?? ""));
  if (!url) redirect("/admin/market?error=link");
  const meta = await fetchDaangnMeta(url);
  await getStore().createMarketPost({
    url,
    title: meta?.title ?? "",
    price: meta?.price ?? null,
    place: meta?.place ?? null,
    imageUrl: meta?.imageUrl ?? null,
    postedAt: meta?.postedAt ?? null,
    ...(meta?.status ? { status: meta.status } : {}),
  });
  done();
  redirect(meta?.title ? "/admin/market?added=1" : "/admin/market?added=manual");
}

export async function updateMarketPost(id: string, formData: FormData) {
  await requireAdmin();
  const status = formData.get("status");
  const patch: MarketPostPatch = {
    title: text(formData.get("title"), 120),
    price: price(formData.get("price")),
    place: text(formData.get("place"), 30) || null,
    imageUrl: https(text(formData.get("imageUrl"), 1000)),
    hidden: formData.get("hidden") === "on",
    ...(isMarketStatus(status) ? { status } : {}),
  };
  await getStore().updateMarketPost(id, patch);
  done();
}

/** 당근에서 제목·사진·가격을 다시 읽는다 (읽은 값만 덮어쓴다) */
export async function refreshMarketPost(id: string, url: string) {
  await requireAdmin();
  const meta = await fetchDaangnMeta(url);
  if (!meta) redirect("/admin/market?error=fetch");
  await getStore().updateMarketPost(id, { ...metaPatch(meta), checkedAt: new Date().toISOString() });
  done();
  redirect(meta.title ? "/admin/market" : "/admin/market?error=fetch");
}

export async function deleteMarketPost(id: string, formData: FormData) {
  await requireAdmin();
  if (formData.get("confirm") !== "on") redirect("/admin/market?error=confirm");
  await getStore().deleteMarketPost(id);
  done();
}

/** 한 번 누를 때 확인하는 글 수. 서버 함수 시간 제한(약 10초)을 넘지 않게 나눠서 확인한다 */
const CHECK_BATCH = 10;
/** 이 시간 안에 확인한 글은 다시 확인하지 않는다 */
const CHECK_FRESH_MS = 30 * 60_000;

const stale = (p: MarketPost, now: number) => !p.checkedAt || now - new Date(p.checkedAt).getTime() > CHECK_FRESH_MS;

/**
 * 당근에서 판매 상태(판매중·예약중·거래완료)와 올린 날짜를 다시 읽는다.
 * 당근에서 지워진 글은 '당근에서 삭제됨'으로 표시하고 주민 화면에서 숨긴다.
 * 주민 화면에서는 매번 확인하지 않는다 (느려지니까). 관리자가 이 버튼을 누를 때만 확인한다.
 */
export async function checkMarketPosts() {
  await requireAdmin();
  const store = getStore();
  const now = Date.now();
  const todo = (await store.listMarketPosts())
    .filter((p) => stale(p, now))
    .sort((a, b) => (a.checkedAt ?? "").localeCompare(b.checkedAt ?? ""));
  const batch = todo.slice(0, CHECK_BATCH);
  const checkedAt = new Date(now).toISOString();
  let gone = 0;
  let fail = 0;
  await Promise.all(
    batch.map(async (p) => {
      const r = await checkDaangn(p.url);
      try {
        if (r === "gone") {
          gone++;
          await store.updateMarketPost(p.id, { gone: true, hidden: true, checkedAt });
        } else if (r) {
          await store.updateMarketPost(p.id, { ...metaPatch(r), checkedAt });
        } else {
          fail++;
          await store.updateMarketPost(p.id, { checkedAt });
        }
      } catch {
        fail++;
      }
    }),
  );
  done();
  const left = todo.length - batch.length;
  redirect(`/admin/market?checked=${batch.length}&left=${left}&gone=${gone}&fail=${fail}`);
}

/** 거래완료 글과 당근에서 삭제된 글을 한꺼번에 지운다 */
export async function deleteClosedMarketPosts(formData: FormData) {
  await requireAdmin();
  if (formData.get("confirm") !== "on") redirect("/admin/market?error=confirm");
  const store = getStore();
  const targets = (await store.listMarketPosts()).filter((p) => p.gone || p.status === "done");
  for (const p of targets) await store.deleteMarketPost(p.id);
  done();
  redirect(`/admin/market?removed=${targets.length}`);
}
