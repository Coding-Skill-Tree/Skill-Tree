import { levelConfig } from "../data/levelConfig.js";

// 邏輯：取得使用者目前等級
export function getCurrentLevel(totalXp) {
  // 邊界限制：若發現totalXp是負數，就立即停止計算
  if (totalXp < 0) return;
  // 篩選符合條件的等級
  const filteredLevel = levelConfig.filter((level) => level.minXp <= totalXp);
  // 回傳最接近xp的等級
  return filteredLevel.at(-1);
}

// 邏輯：計算升級進度
export function getLevelProgress(totalXp) {
  // 如果totalXp是負數就不執行
  if (totalXp < 0) return;

  // 最高等級
  const maxLevel = levelConfig.at(-1);

  // 取得目前等級
  const currentLevel = getCurrentLevel(totalXp);

  // 取得下一個等級
  const nextLevel = levelConfig.find((lv) => {
    if (currentLevel.level === maxLevel.level) {
      return lv.level === currentLevel.level;
    } else {
      return lv.level === currentLevel.level + 1;
    }
  });

  // 計算距離升級還需要多少 XP
  const requiredXp = totalXp >= nextLevel.minXp ? 0 : nextLevel.minXp - totalXp;

  // 計算升級進度百分比
  const levelPercent =
    totalXp >= maxLevel.minXp
      ? 100
      : Math.floor(
          ((totalXp - currentLevel.minXp) /
            (nextLevel.minXp - currentLevel.minXp)) *
            100,
        );

  // 顯示最高等級訊息
  const highestLevelMsg =
    totalXp >= maxLevel.minXp ? "已達到最高等級" : undefined;

  // 將結果放進進度條物件，並回傳
  const levelProgress = {
    currentLevel,
    nextLevel,
    requiredXp,
    levelPercent,
    ...(highestLevelMsg ? { highestLevelMsg } : {}),
  };
  return levelProgress;
}

// console.log(1, getLevelProgress(0));
// console.log(2, getLevelProgress(100));
// console.log(3, getLevelProgress(135));
// console.log(4, getLevelProgress(350));
// console.log(5, getLevelProgress(400));
// console.log(6, getLevelProgress(-1));
