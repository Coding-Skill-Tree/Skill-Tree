import { getCurrentLevel } from "../../dashboard/service/levelService.js";

// 沒有經驗值資料（載入中、未登入、讀取失敗）時顯示的占位
export const EMPTY_STATS = { level: "—", xp: "—" };

// 把後端的累積經驗值換成 sidebar 顯示用的 { level, xp }。
// 等級算法與儀錶板相同（levelConfig），兩處數字才會一致。
export function toSidebarStats(totalXp) {
  const level = getCurrentLevel(totalXp)?.level;
  return level === undefined ? EMPTY_STATS : { level, xp: totalXp };
}
