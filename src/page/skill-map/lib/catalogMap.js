export const CATEGORY_ICONS = {
  html: "html",
  css: "css",
  javascript: "javascript",
  react: "react",
  git: "git",
  "web-foundations": "html",
  "styling-layout": "css",
  programming: "javascript",
  frameworks: "react",
  tooling: "git",
};
export const CATALOG_STATUS_TEXT = {
  locked: "尚未解鎖",
  available: "可查看",
  "in-progress": "進行中",
  completed: "已完成",
};

export function getCatalogNodeStatus(node, completedSkillIds) {
  if (completedSkillIds?.has(node.skillId)) return "completed";
  const meetsPrerequisites = node.prerequisiteSkillIds.every((id) =>
    completedSkillIds?.has(id),
  );
  return meetsPrerequisites ? "available" : "locked";
}
