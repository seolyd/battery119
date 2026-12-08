// 입금 계좌. 계좌번호는 BANK_ACCOUNT 설정에 두고, 은행 이름과 예금주는 여기에 둔다 (BANK_NAME, BANK_HOLDER로 바꿀 수 있다).
const DEFAULT_BANK_NAME = "국민은행";
const DEFAULT_BANK_HOLDER = "조애나앤코";

/** 계좌번호만 (복사용). 설정이 없으면 빈 문자열 */
export function bankNumber(): string {
  return (process.env.BANK_ACCOUNT ?? "").trim();
}

/** 고객에게 보여 줄 입금 계좌: "국민은행 000000 (예금주 조애나앤코)". 계좌번호가 없으면 안내 문장 */
export function bankAccount(): string {
  const number = bankNumber();
  if (!number) return "입금 계좌는 카카오톡으로 안내해 드려요";
  const name = process.env.BANK_NAME || DEFAULT_BANK_NAME;
  const holder = process.env.BANK_HOLDER || DEFAULT_BANK_HOLDER;
  const withName = number.includes("은행") ? number : `${name} ${number}`;
  return withName.includes("예금주") ? withName : `${withName} (예금주 ${holder})`;
}
