// 記住最近一次取得的會員資料，站內換頁時 sidebar 可以直接顯示，不必先閃預設頭像。
// undefined：還不知道是誰；null：確定沒有會員資料；物件：會員資料。
// 累積經驗值同理：undefined 還不知道；null 讀取失敗；數字是經驗值。
// 只存在記憶體：重新整理或登出（整頁導向）後自動清空。
let cachedMember;

export const getCachedMember = () => cachedMember;

export const setCachedMember = (member) => {
  cachedMember = member;
};

let cachedXp;

export const getCachedXp = () => cachedXp;

export const setCachedXp = (xp) => {
  cachedXp = xp;
};
