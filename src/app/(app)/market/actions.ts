"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { extractDaangnUrl, fetchDaangnMeta, imageKey, MARKET_DAILY_LIMIT } from "@/lib/market";
import { getStore } from "@/lib/store";

export interface MarketFormState {
  ok?: string;
  error?: string;
}

/** 주민이 당근 공유 링크를 붙여 넣어 바로 올린다. 사진·제목·가격은 당근에서 읽는다 */
export async function submitMarketPost(_: MarketFormState, form: FormData): Promise<MarketFormState> {
  const session = await getSession();
  if (!session) return { error: "로그인이 필요해요." };
  const url = extractDaangnUrl(String(form.get("link") ?? ""));
  if (!url) return { error: "당근 링크를 찾지 못했어요. 당근에서 [공유하기] → [링크 복사]를 누른 뒤 그대로 붙여 넣어 주세요." };

  const store = getStore();
  const posts = await store.listMarketPosts();
  const dayAgo = Date.now() - 24 * 3600_000;
  const mineToday = posts.filter((p) => p.customerId === session.userId && new Date(p.createdAt).getTime() > dayAgo).length;
  if (mineToday >= MARKET_DAILY_LIMIT) return { error: `하루에 ${MARKET_DAILY_LIMIT}개까지 올릴 수 있어요. 내일 다시 올려 주세요.` };
  if (posts.some((p) => p.url === url)) return { error: "이미 올라온 글이에요." };

  const meta = await fetchDaangnMeta(url);
  if (!meta?.title) return { error: "당근 글을 읽지 못했어요. 링크가 맞는지 확인하고 잠시 뒤 다시 올려 주세요." };
  const key = imageKey(meta.imageUrl);
  if (key && posts.some((p) => imageKey(p.imageUrl) === key)) return { error: "이미 올라온 글이에요." };

  await store.createMarketPost({
    url,
    title: meta.title,
    price: meta.price,
    place: meta.place,
    imageUrl: meta.imageUrl,
    customerId: session.userId,
    postedAt: meta.postedAt,
    ...(meta.status ? { status: meta.status } : {}),
  });
  revalidatePath("/market");
  revalidatePath("/admin/market");
  return { ok: "올렸어요! 아래 목록에서 확인할 수 있어요." };
}

/** 내가 올린 글 지우기 */
export async function deleteMyMarketPost(id: string): Promise<void> {
  const session = await getSession();
  if (!session) return;
  const store = getStore();
  const post = (await store.listMarketPosts()).find((p) => p.id === id);
  if (!post || post.customerId !== session.userId) return;
  await store.deleteMarketPost(id);
  revalidatePath("/market");
  revalidatePath("/admin/market");
}
