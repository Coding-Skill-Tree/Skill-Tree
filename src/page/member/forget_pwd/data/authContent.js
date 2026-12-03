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
  description: "輸入註冊時使用的 Email，以申請密碼重設驗證碼。",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  submitLabel: "寄出驗證碼",
  sendingLabel: "寄送中…",
  backToLogin: "回到登入",
  sentMessage: "驗證碼已寄出，請到信箱查看。驗證碼 10 分鐘內有效。",
  recentRequestMessage: "此 Email 近期已申請過驗證碼，請先查看信箱；如未收到，請於 60 秒後再試。",
  sentConfirm: "前往輸入驗證碼",
  unregisteredEmail: "此帳號尚未註冊",
  goToRegister: "前往註冊",
  genericError: "寄送失敗，請再試一次",
};
