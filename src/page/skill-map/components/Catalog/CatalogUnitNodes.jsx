import {
  CATALOG_STATUS_TEXT,
  getCatalogNodeStatus,
} from "../../lib/catalogMap.js";
import Icon from "../Icon.jsx";

export default function CatalogUnitNodes({
  nodes,
  previousNode,
  nextNode,
  selectedId,
  onSelectNode,
  completedSkillIds,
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
          String(index + 1).padStart(2, "0");
        const status = getCatalogNodeStatus(node, completedSkillIds);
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
            style={{
              "--catalog-x": `${node.position.x * 42}px`,
              "--catalog-mobile-x": `${node.position.x * 25}px`,
              "--catalog-skew": `${horizontalStep * 20.4}deg`,
              "--catalog-mobile-skew": `${horizontalStep * 14}deg`,
            }}
            key={node.skillId}
          >
            <button
              type="button"
              className="node-button"
              aria-pressed={selectedId === node.skillId}
              onClick={() => onSelectNode(node.skillId)}
            >
              <span className="node-icon">{nodeNumber}</span>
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
