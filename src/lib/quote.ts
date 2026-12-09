// 견적 문의: 주민이 아파트 상가 업체에 받고 싶은 시공·수리 견적을 남기면,
// 운영자가 상가 업체에 물어보고 받은 답변(업체·금액·내용)을 대신 올려 준다. 중개 수수료는 받지 않는다.

export interface QuoteCategory {
  key: string;
  emoji: string;
  /** 큰 칸 아래 짧은 설명 (큰 칸만) */
  sub?: string;
  /** 내용 칸 예시 */
  hint: string;
}

/** 큰 칸 */
export const QUOTE_BIG: QuoteCategory[] = [
  { key: "인테리어 신규", emoji: "🏠", sub: "집 전체·새로 꾸미기", hint: "예) 32평 전체 인테리어, 입주 전 3월 중 공사 희망" },
  { key: "인테리어 수리", emoji: "🛠️", sub: "부분 보수·고치기", hint: "예) 욕실 타일 일부가 깨졌어요. 부분 보수 가능한지 궁금해요" },
];

/** 작은 칸 */
export const QUOTE_SMALL: QuoteCategory[] = [
  { key: "도배", emoji: "🧻", hint: "예) 거실·방 2개 도배, 실크 벽지 희망" },
  { key: "바닥/마루", emoji: "🪵", hint: "예) 거실 마루 들뜸 수리, 또는 강마루 전체 교체" },
  { key: "샷시", emoji: "🪟", hint: "예) 거실 샷시 교체, 창문이 잘 안 닫혀요" },
  { key: "중문", emoji: "🚪", hint: "예) 현관 3연동 중문 설치" },
  { key: "전등/조명", emoji: "💡", hint: "예) 거실 등을 LED 로 바꾸고 싶어요" },
  { key: "커튼/블라인드", emoji: "🎐", hint: "예) 거실 창 2개 블라인드, 크기 재러 와 주시면 좋겠어요" },
  { key: "수도", emoji: "🚰", hint: "예) 주방 수전 교체, 물이 새요" },
  { key: "변기/하수구", emoji: "🚽", hint: "예) 욕실 변기가 막혔어요 / 하수구 냄새가 나요" },
  { key: "도어락", emoji: "🔐", hint: "예) 현관 도어락 교체, 지문 인식 제품 희망" },
  { key: "붙박이장", emoji: "🗄️", hint: "예) 안방 붙박이장 설치, 폭 약 3m" },
  { key: "방충망", emoji: "🦟", hint: "예) 거실·방 방충망 교체 4개" },
  { key: "보일러", emoji: "🔥", hint: "예) 보일러 교체, 사용 10년 넘었어요" },
];

export const QUOTE_CATEGORIES = [...QUOTE_BIG, ...QUOTE_SMALL];
export const quoteCategory = (key: string | null | undefined) => QUOTE_CATEGORIES.find((c) => c.key === key) ?? null;

export const QUOTE_WHEN = ["급해요 (이번 주)", "2주 안", "한 달 안", "날짜 상관없어요"] as const;

export type QuoteStatus = "open" | "asking" | "answered" | "closed";
export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  open: "접수",
  asking: "업체에 문의 중",
  answered: "견적 도착",
  closed: "마감",
};
export const isQuoteStatus = (v: unknown): v is QuoteStatus => v === "open" || v === "asking" || v === "answered" || v === "closed";

/** 업체가 준 답변. 운영자가 받아서 적는다 */
export interface QuoteReply {
  /** 업체 이름 (예: 파크리오 상가 ○○인테리어) */
  vendor: string;
  /** 견적 금액 (자유롭게: "35만 원", "현장 확인 후 안내") */
  price: string;
  note: string;
  at: string;
}

export interface QuoteRequest {
  id: string;
  customerId: string | null;
  dong: string;
  ho: string;
  phone: string | null;
  category: string;
  body: string;
  /** 희망 시기 */
  wish: string | null;
  /** 업체가 현장을 봐야 하면 연락처를 알려 줘도 된다 */
  shareContact: boolean;
  status: QuoteStatus;
  replies: QuoteReply[];
  createdAt: string;
  updatedAt: string;
}

export type NewQuoteRequest = Pick<QuoteRequest, "customerId" | "dong" | "ho" | "phone" | "category" | "body" | "wish" | "shareContact">;
export type QuotePatch = Partial<Pick<QuoteRequest, "status" | "replies">>;

/** 한 사람이 하루에 남길 수 있는 견적 문의 수 */
export const QUOTE_DAILY_LIMIT = 5;
