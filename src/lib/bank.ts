/** 고객에게 보여 줄 입금 계좌 (BANK_ACCOUNT 설정). 없으면 안내 문장 */
export function bankAccount(): string {
  return process.env.BANK_ACCOUNT || "입금 계좌는 카카오톡으로 안내해 드려요";
}
