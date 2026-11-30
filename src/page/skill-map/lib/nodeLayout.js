export const NODE_WIDTH = 178;
export const NODE_HEIGHT = 96;

const COLUMN_STEP = 208;
const ROW_STEP = 132;
const PADDING = 24;
const STACK_GAP = 12;

export function getNodeLayout(nodes) {
  if (nodes.length === 0) return { width: 0, height: 0, items: [] };

  const xValues = nodes.map((node) => node.position.x);
  const yValues = nodes.map((node) => node.position.y);
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);
  // Share the same grid origin, but stack colliding nodes so every title remains visible.
  const coordinateCounts = new Map();
  const maxStackByRow = new Map();
  for (const node of nodes) {
    const coordinate = `${node.position.x}:${node.position.y}`;
    const count = (coordinateCounts.get(coordinate) ?? 0) + 1;
    coordinateCounts.set(coordinate, count);
    maxStackByRow.set(
      node.position.y,
      Math.max(maxStackByRow.get(node.position.y) ?? 0, count),
    );
  }

  const rowTops = new Map();
  let extraHeight = 0;
  for (const y of [...maxStackByRow.keys()].sort((a, b) => a - b)) {
    rowTops.set(y, PADDING + (y - minY) * ROW_STEP + extraHeight);
    extraHeight += (maxStackByRow.get(y) - 1) * (NODE_HEIGHT + STACK_GAP);
  }

  const placedAtCoordinate = new Map();

  return {
    width: PADDING * 2 + (maxX - minX) * COLUMN_STEP + NODE_WIDTH,
    height: PADDING * 2 + (maxY - minY) * ROW_STEP + NODE_HEIGHT + extraHeight,
    items: nodes.map((node) => {
      const coordinate = `${node.position.x}:${node.position.y}`;
      const stackIndex = placedAtCoordinate.get(coordinate) ?? 0;
      placedAtCoordinate.set(coordinate, stackIndex + 1);
      return {
        node,
        left: PADDING + (node.position.x - minX) * COLUMN_STEP,
        top: rowTops.get(node.position.y) + stackIndex * (NODE_HEIGHT + STACK_GAP),
      };
    }),
  };
}
