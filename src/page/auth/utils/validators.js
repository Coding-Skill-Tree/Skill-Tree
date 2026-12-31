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

// 網域標籤不可用連字號開頭／結尾，最末標籤需是有效字母 TLD 或 punycode。
// 這會在送出前擋下像 test@23.23 這種明顯無效的地址。
const EMAIL_PATTERN = /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+(?:[A-Za-z]{2,63}|xn--[A-Za-z0-9-]{2,59})$/i;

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
