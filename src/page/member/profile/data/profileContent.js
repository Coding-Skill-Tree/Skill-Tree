// 個人檔案頁，以及登出按鈕、RequireMember 共用的文字與路徑。

export const ROUTES = {
  introduce: "/skilltree", // 介紹頁，登出後回到這裡
  login: "/login",
  onboarding: "/onboarding",
};

export const PROFILE_TEXT = {
  title: "個人檔案",
  basicInfoTitle: "基本資料",
  labels: {
    avatar: "角色",
    username: "暱稱",
    email: "Email",
    joinDate: "加入日期",
  },
  edit: "編輯",
  editLabel: "編輯基本資料",
  save: "儲存",
  saving: "儲存中…",
  cancel: "取消",
  saveFailed: "儲存失敗，請再試一次",
  usernameTaken: "此暱稱已被使用",
  logout: "登出",
  loggingOut: "登出中…",
  logoutFailed: "登出失敗，請再試一次",
  loading: "載入中…",
  loadFailed: "載入失敗，請再試一次",
  retry: "重試",
};
