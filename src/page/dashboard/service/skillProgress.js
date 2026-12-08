import { apiRequest } from "../../../services/api.js";

const VERSION_MISMATCH_MESSAGE = "技能目錄正在更新，請重新載入。";

function validVersion(value) {
  return typeof value === "string" || (Number.isSafeInteger(value) && value >= 0);
}

export function aggregateSkillProgress(catalog, progress) {
  if (!catalog || !Array.isArray(catalog.categories) || !Array.isArray(catalog.skills)) {
    throw new Error("技能目錄格式不正確。");
  }
  if (!progress || !Array.isArray(progress.completedSkillIds)) {
    throw new Error("會員進度格式不正確。");
  }

  const completedIds = new Set(progress.completedSkillIds.filter((id) => typeof id === "string"));
  const categories = new Map(catalog.categories.map((category) => [category.id, {
    id: category.id,
    name: category.name || "未分類",
    sortOrder: Number.isFinite(category.sortOrder) ? category.sortOrder : Number.MAX_SAFE_INTEGER,
    total: 0,
    completed: 0,
    percent: 0,
  }]));
  const knownSkillIds = new Set();
  const uncategorized = { id: "__uncategorized__", name: "未分類", sortOrder: Number.MAX_SAFE_INTEGER, total: 0, completed: 0, percent: 0 };

  for (const skill of catalog.skills) {
    if (!skill || typeof skill.skillId !== "string" || knownSkillIds.has(skill.skillId)) continue;
    knownSkillIds.add(skill.skillId);
    let category = categories.get(skill.categoryId);
    if (!category) {
      if (typeof skill.category === "string" && skill.category.trim()) {
        const fallbackId = skill.categoryId || `__category_${skill.category.trim()}__`;
        category = categories.get(fallbackId);
        if (!category) {
          category = { id: fallbackId, name: skill.category.trim(), sortOrder: Number.MAX_SAFE_INTEGER, total: 0, completed: 0, percent: 0 };
          categories.set(fallbackId, category);
        }
      } else {
        category = uncategorized;
      }
    }
    category.total += 1;
    if (completedIds.has(skill.skillId)) category.completed += 1;
  }

  const rows = [...categories.values(), ...(uncategorized.total ? [uncategorized] : [])]
    .filter((category) => category.total > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  for (const row of rows) row.percent = row.total ? Math.round((row.completed / row.total) * 100) : 0;

  const total = knownSkillIds.size;
  const completed = [...completedIds].filter((id) => knownSkillIds.has(id)).length;
  return {
    catalogVersion: catalog.catalogVersion,
    revision: progress.revision,
    total,
    completed,
    incomplete: total - completed,
    percent: total ? Math.round((completed / total) * 100) : 0,
    categories: rows,
  };
}

export async function loadSkillProgress({ request = apiRequest } = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const [catalog, progress] = await Promise.all([
      request("/skills"),
      request("/progress"),
    ]);
    if (!validVersion(catalog?.catalogVersion) || !validVersion(progress?.catalogVersion)) {
      throw new Error("技能進度版本資料不正確，請稍後重試。");
    }
    if (String(catalog.catalogVersion) !== String(progress.catalogVersion)) {
      if (attempt === 0) continue;
      throw new Error(VERSION_MISMATCH_MESSAGE);
    }
    return aggregateSkillProgress(catalog, progress);
  }
  throw new Error(VERSION_MISMATCH_MESSAGE);
}
