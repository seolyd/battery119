"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { notifyQuoteAnswered } from "@/lib/notify";
import { isQuoteStatus } from "@/lib/quote";
import { getStore } from "@/lib/store";

const text = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max);

function done() {
  revalidatePath("/admin/quotes");
  revalidatePath("/quote");
}

/** 업체가 준 견적을 올린다. 고객에게 알림을 보낸다 */
export async function addQuoteReply(id: string, form: FormData) {
  await requireAdmin();
  const vendor = text(form.get("vendor"), 60);
  const price = text(form.get("price"), 60);
  const note = text(form.get("note"), 1000);
  if (!vendor || (!price && !note)) return;
  const store = getStore();
  const q = await store.getQuote(id);
  if (!q) return;
  const updated = await store.updateQuote(id, {
    replies: [...q.replies, { vendor, price, note, at: new Date().toISOString() }],
    status: "answered",
  });
  await notifyQuoteAnswered(updated);
  done();
}

export async function removeQuoteReply(id: string, index: number) {
  await requireAdmin();
  const store = getStore();
  const q = await store.getQuote(id);
  if (!q) return;
  const replies = q.replies.filter((_, i) => i !== index);
  await store.updateQuote(id, { replies, ...(replies.length === 0 && q.status === "answered" ? { status: "asking" as const } : {}) });
  done();
}

export async function setQuoteStatus(id: string, form: FormData) {
  await requireAdmin();
  const status = form.get("status");
  if (!isQuoteStatus(status)) return;
  await getStore().updateQuote(id, { status });
  done();
}
