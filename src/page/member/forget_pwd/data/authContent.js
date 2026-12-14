// 忘記密碼頁的文字與路徑。
// 重設密碼頁的文字放在 src/page/member/reset_pwd/data/resetContent.js。

export const SITE_NAME = "Skill Tree";

export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  onboarding: "/onboarding",
  learn: "/skillmap",
  forgotPassword: "/forgot-password",
};

export const FORGOT_TEXT = {
  title: "忘記密碼",
  description: "輸入 Email 申請密碼重設；若此 Email 已註冊，驗證碼會寄到信箱。",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  submitLabel: "寄出驗證碼",
  sendingLabel: "寄送中…",
  sentMessage: "若此 Email 已註冊且可寄送，驗證碼會寄到信箱。請檢查收件匣與垃圾郵件；驗證碼 10 分鐘內有效。",
  sentConfirm: "前往輸入驗證碼",
  genericError: "寄送失敗，請再試一次",
};
