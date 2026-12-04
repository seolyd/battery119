import { describe, expect, it } from "vitest";
import { inquiryText, inquiryTopic, INQUIRY_TOPICS, withTopic } from "@/lib/inquiry";
import { simpleMessage } from "@/lib/messages";

describe("문의 종류", () => {
  it("맡길 품목 요청이 선택지에 있다", () => {
    expect(INQUIRY_TOPICS).toContain("맡길 품목 늘려주세요");
  });

  it("종류를 붙이고 다시 읽는다", () => {
    const b = withTopic("맡길 품목 늘려주세요", "운동화 세탁도 해 주세요");
    expect(inquiryTopic(b)).toBe("맡길 품목 늘려주세요");
    expect(inquiryText(b)).toBe("운동화 세탁도 해 주세요");
  });

  it("모르는 종류는 붙이지 않는다", () => {
    expect(withTopic("<x>", "안녕하세요")).toBe("안녕하세요");
    expect(inquiryTopic("[아무거나] 안녕")).toBeNull();
    expect(inquiryText("[아무거나] 안녕")).toBe("[아무거나] 안녕");
  });
});

describe("운영자 알림", () => {
  it("입금 완료 알림에 동호수와 금액이 나온다", () => {
    const m = simpleMessage("ADMIN_PAYMENT_REPORTED", { 동호: "215동 1203호", 제품: "칼갈이", 금액: "24,000원" });
    expect(m?.title).toBe("입금 완료 알림");
    expect(m?.lines.join(" ")).toContain("215동 1203호");
    expect(m?.lines.join(" ")).toContain("24,000원");
  });

  it("새 문의 알림에 종류와 내용이 나온다", () => {
    const m = simpleMessage("ADMIN_NEW_INQUIRY", { 동호: "215동 1203호", 문의종류: "맡길 품목 늘려주세요", 내용: "운동화 세탁" });
    expect(m?.title).toContain("맡길 품목 늘려주세요");
    expect(m?.lines).toContain("운동화 세탁");
  });
});
