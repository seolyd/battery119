import { describe, expect, it } from "vitest";
import { toRow } from "@/lib/store/supabase";

describe("toRow", () => {
  it("단지 당근 새 칸을 DB 칸 이름으로 바꾼다", () => {
    expect(toRow({ postedAt: "2026-12-08T12:04:23.747Z", checkedAt: "2026-12-09T00:00:00.000Z", gone: true, imageUrl: "https://x" })).toEqual({
      posted_at: "2026-12-08T12:04:23.747Z",
      checked_at: "2026-12-09T00:00:00.000Z",
      gone: true,
      image_url: "https://x",
    });
  });
});
