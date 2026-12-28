import { getCatalogNodeStatus } from "./catalogMap.js";

export const TREE_TRACKS = ["html", "css", "javascript", "react", "git"];

export const TREE_ROUTES = [
  ["start", "html"],
  ["start", "git"],
  ["html", "css"],
  ["html", "javascript"],
  ["css", "react"],
  ["javascript", "react"],
  ["react", "finish"],
  ["git", "finish"],
];

export function getTrackPreview(units, completedSkillIds) {
  const nodes = units.flatMap((unit) => unit.nodes);
  if (!nodes.some((node) => completedSkillIds?.has(node.skillId))) {
    return nodes.slice(0, 2);
  }

  const next = nodes.findIndex((node) =>
    getCatalogNodeStatus(node, completedSkillIds) === "available",
  );
  const current = next < 0 ? nodes.length - 1 : next;
  return nodes.slice(Math.max(0, current - 1), current + 2);
}

export function getTreeRoutes(boxes) {
  const firstTop = Math.min(boxes.html?.top ?? Infinity, boxes.git?.top ?? Infinity);
  const branchTop = Math.min(boxes.css?.top ?? Infinity, boxes.javascript?.top ?? Infinity);
  const branchBottom = Math.max(boxes.css?.bottom ?? 0, boxes.javascript?.bottom ?? 0);
  const finishFrom = Math.max(boxes.react?.bottom ?? 0, boxes.git?.bottom ?? 0);

  return TREE_ROUTES.flatMap(([from, to]) => {
    const source = boxes[from];
    const target = boxes[to];
    if (!source || !target) return [];

    let joinY = (source.bottom + target.top) / 2;
    let targetX = target.x;
    // Shared turns stay in the gap between rows, outside all track panels.
    if (from === "start") joinY = (source.bottom + firstTop) / 2;
    if (from === "html") joinY = (source.bottom + branchTop) / 2;
    if (to === "react") {
      joinY = (branchBottom + target.top) / 2;
      targetX += from === "css" ? -16 : 16;
    }
    if (to === "finish") {
      joinY = (finishFrom + target.top) / 2;
      targetX += from === "react" ? -16 : 16;
    }
    return [{
      from,
      to,
      path: `M ${source.x} ${source.bottom} V ${joinY} H ${targetX} V ${target.top - 4}`,
    }];
  });
}
