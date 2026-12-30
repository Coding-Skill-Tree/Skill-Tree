// 重設密碼驗證碼的重寄冷卻：記「可重寄的時間點」，重新整理後可以接著倒數。
// 只用來顯示畫面，實際的寄送限制在後端（同一個 Email 60 秒一次）。
const KEY = "passwordResetResend";
const COOLDOWN_MS = 60_000;

function read() {
  return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
}

export function startCooldown(email) {
  const saved = read();
  // 同一個 Email 還在冷卻中時後端不會重寄，保留原本的時間
  if (saved?.email === email && saved.resendAt > Date.now()) return;
  sessionStorage.setItem(KEY, JSON.stringify({ email, resendAt: Date.now() + COOLDOWN_MS }));
}

// 沒有紀錄或已經到期都是 0
export function remainingSeconds() {
  return Math.max(0, Math.ceil(((read()?.resendAt ?? 0) - Date.now()) / 1000));
}
