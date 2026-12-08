"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { extractDaangnUrl, fetchDaangnMeta, isMarketStatus, type MarketPostPatch } from "@/lib/market";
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
  const patch: MarketPostPatch = {};
  if (meta.title) patch.title = meta.title;
  if (meta.imageUrl) patch.imageUrl = meta.imageUrl;
  if (meta.price !== null) patch.price = meta.price;
  if (meta.place) patch.place = meta.place;
  if (meta.status) patch.status = meta.status;
  await getStore().updateMarketPost(id, patch);
  done();
  redirect(meta.title ? "/admin/market" : "/admin/market?error=fetch");
}

export async function deleteMarketPost(id: string, formData: FormData) {
  await requireAdmin();
  if (formData.get("confirm") !== "on") redirect("/admin/market?error=confirm");
  await getStore().deleteMarketPost(id);
  done();
}
