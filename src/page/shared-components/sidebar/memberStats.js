import { getLevelProgress } from "../../dashboard/service/levelService.js";

// 沒有經驗值資料（載入中、未登入、讀取失敗）時顯示的占位
export const EMPTY_STATS = { level: "—", xp: "—", percent: 0 };

// 把後端的累積經驗值換成 sidebar 顯示用的 { level, xp, percent }。
// 等級與進度百分比的算法都與儀錶板相同（levelConfig），兩處數字才會一致。
// percent：目前等級內的進度（0–100），給 EXP 進度條用；最高等級為 100。
export function toSidebarStats(totalXp) {
  const progress = getLevelProgress(totalXp);
  if (!progress) return EMPTY_STATS;
  return {
    level: progress.currentLevel.level,
    xp: totalXp,
    percent: progress.levelPercent,
  };
}
