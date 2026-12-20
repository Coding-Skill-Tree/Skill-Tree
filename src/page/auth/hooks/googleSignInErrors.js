import { ApiRequestError } from "../../../services/api.js";

export const GENERIC_AUTH_ERROR = "系統錯誤，請稍後再試。";

// 這些錯誤碼的伺服器訊息可以直接給使用者看；其他失敗一律顯示通用訊息。
const SHOWN_GOOGLE_ERROR_CODES = [
  "ACCOUNT_SUSPENDED",
  "GOOGLE_ACCOUNT_MISMATCH",
  "GOOGLE_EMAIL_UNVERIFIED",
  "INVALID_GOOGLE_CREDENTIAL",
  "RATE_LIMITED",
];

export function getGoogleErrorMessage(error) {
  const known = error instanceof ApiRequestError && SHOWN_GOOGLE_ERROR_CODES.includes(error.code);
  return known ? error.message : GENERIC_AUTH_ERROR;
}
