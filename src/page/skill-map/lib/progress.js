import { skills } from "../data/skills.js";

export const STORAGE_KEY = "skill-tree:progress:v1";
export const statusText = {
  available: "可開始",
  "in-progress": "進行中",
  completed: "已完成",
  locked: "尚未解鎖",
};

export const getNodes = (skill) =>
  skill?.units?.flatMap((unit) => unit.nodes ?? []) ?? [];

export const getAllNodes = (skills = []) => skills.flatMap(getNodes);

// Static data supports the existing profile, introduction preview, and legacy
// callers. The live skill map passes its API catalog explicitly.
export const allNodes = getAllNodes(skills);

export const createNodeIndex = (nodes = []) =>
  new Map(nodes.map((node) => [node.id, node]));

export const nodeById = createNodeIndex(allNodes);

export const getPrerequisiteIds = (node) => {
  if (Array.isArray(node?.prerequisiteSkillIds)) {
    return node.prerequisiteSkillIds;
  }
  return node?.prerequisite ? [node.prerequisite] : [];
};

// XP values remain demo-only until the backend defines the award rules.
export const xpFor = (node) =>
  ({ lesson: 100, "unit-challenge": 150, "final-challenge": 200 }[
    node.type
  ] ?? 0);
export const levelFor = (xp) => Math.floor(xp / 500) + 1;

export function getStatus(node, progress) {
  if (!node) return "locked";
  if (
    getPrerequisiteIds(node).some(
      (id) => progress[id] !== "completed",
    )
  ) {
    return "locked";
  }
  return progress[node.id] === "completed"
    ? "completed"
    : progress[node.id] === "in-progress"
      ? "in-progress"
      : "available";
}

export function startNode(progress, nodeId, index = nodeById) {
  const node = index.get(nodeId);
  if (!node || getStatus(node, progress) !== "available") {
    return progress;
  }
  return { ...progress, [nodeId]: "in-progress" };
}

export function completeNode(progress, nodeId, index = nodeById) {
  const node = index.get(nodeId);
  if (!node || getStatus(node, progress) !== "in-progress") {
    return progress;
  }
  return { ...progress, [nodeId]: "completed" };
}

export function getNewlyUnlockedNodes(nodes, before, after) {
  return nodes.filter(
    (node) =>
      getStatus(node, before) === "locked" &&
      getStatus(node, after) !== "locked",
  );
}

export function getStats(nodes, progress) {
  const completed = nodes.filter(
    (node) => getStatus(node, progress) === "completed",
  );
  const xp = completed.reduce((sum, node) => sum + xpFor(node), 0);
  return {
    completed: completed.length,
    total: nodes.length,
    xp,
    level: levelFor(xp),
    percent: nodes.length
      ? Math.round((completed.length / nodes.length) * 100)
      : 0,
  };
}

export function nextNode(skill, progress) {
  const nodes = getNodes(skill);
  return (
    nodes.find((node) => {
      const status = getStatus(node, progress);
      return status !== "completed" && status !== "locked";
    }) ?? nodes.at(-1)
  );
}

// Discard unknown IDs, invalid statuses, and records that skip prerequisites.
export function sanitizeProgress(raw, nodes = allNodes) {
  const clean = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return clean;
  const knownIds = new Set(nodes.map((node) => node.id));
  for (const node of nodes) {
    if (
      getPrerequisiteIds(node).some(
        (id) => !knownIds.has(id) || raw[id] !== "completed",
      )
    ) {
      continue;
    }
    if (["completed", "in-progress"].includes(raw[node.id])) {
      clean[node.id] = raw[node.id];
    }
  }
  return clean;
}
