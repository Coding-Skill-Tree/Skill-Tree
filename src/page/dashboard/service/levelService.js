import { levelConfig } from "../data/levelConfig.js";

function isValidXp(totalXp) {
  return Number.isSafeInteger(totalXp) && totalXp >= 0;
}

// Return the highest configured level whose XP threshold has been reached.
export function getCurrentLevel(totalXp) {
  if (!isValidXp(totalXp) || levelConfig.length === 0) return undefined;

  return levelConfig.reduce((current, level) => (
    level.minXp <= totalXp ? level : current
  ), undefined);
}

// Return level progress, or undefined when XP is invalid or no level is configured.
export function getLevelProgress(totalXp) {
  if (!isValidXp(totalXp) || levelConfig.length === 0) return undefined;

  const currentLevel = getCurrentLevel(totalXp);
  if (!currentLevel) return undefined;

  const currentIndex = levelConfig.indexOf(currentLevel);
  const isMaxLevel = currentIndex === levelConfig.length - 1;
  const nextLevel = isMaxLevel ? currentLevel : levelConfig[currentIndex + 1];
  const levelPercent = isMaxLevel
    ? 100
    : Math.floor(
      ((totalXp - currentLevel.minXp)
        / (nextLevel.minXp - currentLevel.minXp)) * 100,
    );

  return {
    currentLevel,
    nextLevel,
    requiredXp: isMaxLevel ? 0 : nextLevel.minXp - totalXp,
    levelPercent,
    ...(isMaxLevel ? { highestLevelMsg: "已達到最高等級" } : {}),
  };
}

export function hasLeveledUp(previousXp, currentXp) {
  const previousLevel = getCurrentLevel(previousXp);
  const currentLevel = getCurrentLevel(currentXp);

  return Boolean(previousLevel && currentLevel && currentLevel.level > previousLevel.level);
}
