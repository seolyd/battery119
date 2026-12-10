"use server";

import { countFromCookie } from "@/lib/trafficServer";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { notifyAdminQuote } from "@/lib/notify";
import { QUOTE_DAILY_LIMIT, QUOTE_WHEN, quoteCategory } from "@/lib/quote";
import { getStore } from "@/lib/store";

export interface QuoteFormState {
  error?: string;
}

const MAX_BODY = 1000;

export async function sendQuote(_: QuoteFormState, form: FormData): Promise<QuoteFormState> {
  const session = await getSession();
  if (!session) return { error: "로그인이 필요해요." };
  const cat = quoteCategory(String(form.get("category") ?? ""));
  if (!cat) return { error: "견적 받을 항목을 골라 주세요." };
  const body = String(form.get("body") ?? "").trim();
  if (body.length < 2) return { error: "어떤 작업이 필요한지 적어 주세요." };
  if (body.length > MAX_BODY) return { error: `내용은 ${MAX_BODY}자까지 적을 수 있어요.` };
  const wishRaw = String(form.get("wish") ?? "");
  const wish = (QUOTE_WHEN as readonly string[]).includes(wishRaw) ? wishRaw : null;

  const store = getStore();
  const since = Date.now() - 24 * 3600_000;
  const mine = await store.listQuotes({ customerId: session.userId });
  if (mine.filter((q) => new Date(q.createdAt).getTime() > since).length >= QUOTE_DAILY_LIMIT) {
    return { error: `견적 문의는 하루에 ${QUOTE_DAILY_LIMIT}개까지 남길 수 있어요.` };
  }

  const c = session.customer;
  const q = await store.createQuote({
    customerId: c.id,
    dong: c.dong,
    ho: c.ho,
    phone: c.phone ?? null,
    category: cat.key,
    body,
    wish,
    shareContact: form.get("shareContact") === "on",
  });
  await Promise.all([notifyAdminQuote(q), countFromCookie("quote")]);
  revalidatePath("/quote");
  revalidatePath("/admin/quotes");
  redirect("/quote?sent=1");
}

/** 내 견적 문의 마감 (더 받지 않아도 될 때) */
export async function closeMyQuote(id: string) {
  const session = await getSession();
  if (!session) return;
  const store = getStore();
  const q = await store.getQuote(id);
  if (!q || q.customerId !== session.userId || q.status === "closed") return;
  await store.updateQuote(id, { status: "closed" });
  revalidatePath("/quote");
  revalidatePath("/admin/quotes");
}
