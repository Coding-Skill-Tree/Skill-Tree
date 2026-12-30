// 登入、註冊、忘記密碼、重設密碼共用的欄位規則與訊息（和 API 相同）。
// 驗證函式回傳空字串代表沒有錯誤。

export const MESSAGES = {
  email: "請輸入有效的 Email",
  password: "密碼需為 8 ~ 25 個字，且英文字母與數字都要有",
  confirm: "兩次輸入的密碼不一致",
};

// Email：去掉前後空白並整個轉小寫（同後端 backend/src/lib/validation.js 的 normalizeEmail）
export function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

// 有效格式：local@domain，網域至少一個點、不含空白、最多 100 個字
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value) {
  const email = normalizeEmail(value);
  if (!email || email.length > 100 || !EMAIL_PATTERN.test(email)) return MESSAGES.email;
  return "";
}

// 密碼：8～25 個字，只能是英文字母與數字，且兩種都要有
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9]{8,25}$/;

export function validatePassword(value) {
  return PASSWORD_PATTERN.test(value) ? "" : MESSAGES.password;
}

export function validateConfirm(password, confirm) {
  return password === confirm ? "" : MESSAGES.confirm;
}
