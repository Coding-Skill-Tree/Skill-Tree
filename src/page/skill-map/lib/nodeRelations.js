import { NODE_HEIGHT, NODE_WIDTH } from "./nodeLayout.js";

const ARROW_GAP = 6;

function relationPath(source, target) {
  const horizontalDirection = Math.sign(target.left - source.left);
  if (horizontalDirection !== 0) {
    const startX = source.left + (horizontalDirection > 0 ? NODE_WIDTH : 0);
    const endX = target.left + (horizontalDirection > 0 ? -ARROW_GAP : NODE_WIDTH + ARROW_GAP);
    const startY = source.top + NODE_HEIGHT / 2;
    const endY = target.top + NODE_HEIGHT / 2;
    const middleX = (startX + endX) / 2;
    return `M ${startX} ${startY} C ${middleX} ${startY}, ${middleX} ${endY}, ${endX} ${endY}`;
  }

  const verticalDirection = Math.sign(target.top - source.top);
  const startX = source.left + NODE_WIDTH / 2;
  const endX = target.left + NODE_WIDTH / 2;
  const startY = source.top + (verticalDirection > 0 ? NODE_HEIGHT : 0);
  const endY = target.top + (verticalDirection > 0 ? -ARROW_GAP : NODE_HEIGHT + ARROW_GAP);
  const middleY = (startY + endY) / 2;
  return `M ${startX} ${startY} C ${startX} ${middleY}, ${endX} ${middleY}, ${endX} ${endY}`;
}

export function getNodeRelations(layout) {
  const itemsById = new Map(layout.items.map((item) => [item.node.skillId, item]));
  const relations = [];
  const unresolved = [];

  for (const target of layout.items) {
    for (const prerequisiteId of new Set(target.node.prerequisiteSkillIds)) {
      const source = itemsById.get(prerequisiteId);
      if (!source || source === target) {
        unresolved.push({ prerequisiteId, skillId: target.node.skillId });
        continue;
      }
      relations.push({
        fromId: source.node.skillId,
        fromTitle: source.node.title,
        toId: target.node.skillId,
        toTitle: target.node.title,
        path: relationPath(source, target),
      });
    }
  }

  return { relations, unresolved };
}
