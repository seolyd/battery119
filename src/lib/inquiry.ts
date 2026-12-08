// 문의 종류. DB를 바꾸지 않도록 문의 본문 맨 앞에 "[종류] "로 붙여 저장한다.

export const INQUIRY_TOPICS = ["주문·진행 문의", "가격 문의", "맡길 품목 늘려주세요", "단지 당근 공유", "기타"] as const;
export type InquiryTopic = (typeof INQUIRY_TOPICS)[number];

export function withTopic(topic: string, body: string): string {
  return (INQUIRY_TOPICS as readonly string[]).includes(topic) ? `[${topic}] ${body}` : body;
}

/** 본문 앞에 붙은 종류. 없으면 null */
export function inquiryTopic(body: string): InquiryTopic | null {
  const m = /^\[([^\]]+)\] /.exec(body);
  return m && (INQUIRY_TOPICS as readonly string[]).includes(m[1]) ? (m[1] as InquiryTopic) : null;
}

/** 종류를 뺀 본문 */
export function inquiryText(body: string): string {
  return inquiryTopic(body) ? body.replace(/^\[[^\]]+\] /, "") : body;
}
