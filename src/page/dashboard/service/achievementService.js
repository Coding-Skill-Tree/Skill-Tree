import { apiRequest } from '../../../services/api.js';

export function getMemberAchievements() {
  return apiRequest('/progress/achievements');
}

export const achievementDefinitions = Object.freeze([
  Object.freeze({
    id: "first-steps",
    name: "初次啟程",
    description: "累積獲得 100 XP",
    criterion: Object.freeze({ type: "total_xp", threshold: 100 }),
  }),
  Object.freeze({
    id: "learning-beginner",
    name: "學習新手",
    description: "完成 1 個技能",
    criterion: Object.freeze({ type: "completed_skills", threshold: 1 }),
  }),
  Object.freeze({
    id: "steady-growth",
    name: "穩定成長",
    description: "完成 5 個技能",
    criterion: Object.freeze({ type: "completed_skills", threshold: 5 }),
  }),
  Object.freeze({
    id: "keep-improving",
    name: "持續精進",
    description: "累積獲得 500 XP",
    criterion: Object.freeze({ type: "total_xp", threshold: 500 }),
  }),
  Object.freeze({
    id: "skill-explorer",
    name: "技能探索者",
    description: "完成 10 個技能",
    criterion: Object.freeze({ type: "completed_skills", threshold: 10 }),
  }),
]);

function parseTotalXp(value) {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return BigInt(value);
  }
  if (typeof value === "string" && /^(0|[1-9]\d*)$/.test(value)) {
    return BigInt(value);
  }
  throw new TypeError("totalXp 必須是非負安全整數或十進位整數字串。");
}

function normalizeIds(value, fieldName) {
  if (!Array.isArray(value) || value.some((id) => typeof id !== "string" || id.length === 0)) {
    throw new TypeError(`${fieldName} 必須是非空字串組成的陣列。`);
  }
  return new Set(value);
}

/**
 * Evaluates achievement eligibility from authoritative values supplied by the caller.
 * Persistence is deliberately separate; `earnedAchievementIds` represents records
 * already stored for this member and may be omitted for a first evaluation.
 */
export function evaluateAchievements({ totalXp, completedSkillIds, earnedAchievementIds = [] } = {}) {
  const xp = parseTotalXp(totalXp);
  const completed = normalizeIds(completedSkillIds, "completedSkillIds");
  const earned = normalizeIds(earnedAchievementIds, "earnedAchievementIds");
  const completedCount = completed.size;

  return achievementDefinitions.map((definition) => {
    const eligible = definition.criterion.type === "total_xp"
      ? xp >= BigInt(definition.criterion.threshold)
      : completedCount >= definition.criterion.threshold;
    const isEarned = earned.has(definition.id);
    return {
      ...definition,
      criterion: { ...definition.criterion },
      eligible,
      earned: isEarned,
      status: isEarned ? "earned" : eligible ? "eligible" : "locked",
    };
  });
}
