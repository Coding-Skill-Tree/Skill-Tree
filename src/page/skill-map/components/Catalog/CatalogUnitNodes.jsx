import {
  CATALOG_STATUS_TEXT,
  getCatalogNodeStatus,
} from "../../lib/catalogMap.js";
import Icon from "../Icon.jsx";

const CHALLENGE_HEXAGON = "50,0 93.30127,25 93.30127,75 50,100 6.69873,75 6.69873,25";

export default function CatalogUnitNodes({
  nodes,
  previousNode,
  nextNode,
  selectedId,
  onSelectNode,
  completedSkillIds,
  treeMode = false,
  firstNodeIndex = 0,
}) {
  return (
    <ol className="node-list catalog-route-nodes">
      {nodes.map((node, index) => {
        const nextInUnit = nodes[index + 1];
        const next = nextInUnit ?? nextNode;
        const connectsToNext = next?.prerequisiteSkillIds.includes(
          node.skillId,
        );
        const connectsFromPreviousUnit =
          index === 0 &&
          previousNode &&
          node.prerequisiteSkillIds.includes(previousNode.skillId);
        const horizontalStep = connectsToNext
          ? next.position.x - node.position.x
          : 0;
        const nodeNumber =
          node.skillId.match(/^[A-Z](\d{2})$/u)?.[1] ??
          String(firstNodeIndex + index + 1).padStart(2, "0");
        const status = getCatalogNodeStatus(node, completedSkillIds);
        const isChallenge =
          node.nodeType === "unit-challenge" || node.nodeType === "final-challenge";
        const edgeClass = connectsToNext
          ? nextInUnit
            ? " has-map-edge"
            : " has-map-edge has-unit-exit"
          : "";
        return (
          <li
            className={`skill-node catalog-route-node node-${node.nodeType} is-${status}${edgeClass}${connectsFromPreviousUnit ? " has-unit-entry" : ""}`}
            data-position-x={node.position.x}
            data-position-y={node.position.y}
            data-connects-to={connectsToNext ? next.skillId : undefined}
            data-tree-edge-open={treeMode && connectsToNext
              ? getCatalogNodeStatus(next, completedSkillIds) !== "locked"
              : undefined}
            style={{
              "--catalog-x": `${node.position.x * 42}px`,
              "--catalog-mobile-x": `${node.position.x * 25}px`,
              "--catalog-skew": `${horizontalStep * 20.4}deg`,
              "--catalog-mobile-skew": `${horizontalStep * 14}deg`,
              ...(treeMode && {
                "--tree-x": `${node.position.x * 22}px`,
                "--tree-skew": `${Math.atan2(horizontalStep * 22, 100) * (180 / Math.PI)}deg`,
              }),
            }}
            key={node.skillId}
          >
            <button
              type="button"
              className="node-button"
              aria-pressed={selectedId === node.skillId}
              onClick={() => onSelectNode(node.skillId)}
            >
              <span className={isChallenge ? "node-icon is-challenge" : "node-icon"}>
                {isChallenge && (
                  <svg className="node-challenge-shape" viewBox="0 0 100 100" aria-hidden="true">
                    <polygon
                      className="node-challenge-ring"
                      points={CHALLENGE_HEXAGON}
                      transform="translate(50 50) scale(1.11) translate(-50 -50)"
                    />
                    <polygon
                      className="node-challenge-face"
                      points={CHALLENGE_HEXAGON}
                    />
                  </svg>
                )}
                {nodeNumber}
              </span>
              <span className="node-title">{node.title}</span>
              <span className="node-stars">{node.categoryName}</span>
              <span className="node-status">
                {status === "locked" && <Icon name="lock" />}
                {CATALOG_STATUS_TEXT[status]}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
