import Icon from "./Icon.jsx";
import { getPrerequisiteIds, statusText } from "../lib/progress.js";
export default function SkillNode({
  node,
  nodeById,
  status,
  selected,
  connectsToNext,
  onSelect,
}) {
  const done = status === "completed";
  const prerequisites = getPrerequisiteIds(node);
  const nodeLabel = /^[A-Z]\d{2}$/u.test(node.id)
    ? node.id.slice(1)
    : node.id.slice(0, 2).toUpperCase();
  return (
    <li
      className={`skill-node is-${status} node-${node.type}${connectsToNext ? " has-map-edge" : ""}`}
      id={`node-${node.id}`}
      data-node-id={node.id}
      data-status={status}
      data-prerequisites={prerequisites.join(",")}
      data-position-x={node.position?.x}
      data-position-y={node.position?.y}
    >
      <button
        type="button"
        className="node-button"
        aria-pressed={selected}
        onClick={() => onSelect(node.id)}
        aria-label={`${node.id} ${node.title}，${statusText[status]}${prerequisites.length ? `，前置節點：${prerequisites.map((id) => nodeById.get(id)?.title ?? id).join("、")}` : "，沒有前置節點"}`}
      >
        <span className="node-icon" aria-hidden="true">
          {done ? (
            "✓"
          ) : node.type === "lesson" ? (
            nodeLabel
          ) : (
            <Icon name="flag" />
          )}
        </span>
        <span className="node-title">{node.title}</span>
        <span className="node-relation">
          {prerequisites.length
            ? `前置：${prerequisites
                .map((id) => nodeById.get(id)?.title ?? id)
                .join("、")}`
            : "起點節點"}
        </span>
        <span className="node-stars" aria-label={`${done ? 3 : 0} 顆示範星星`}>
          {done ? "★★★" : "☆☆☆"}
        </span>
        <span className="node-status">
          {status === "locked" && <Icon name="lock" />}
          {statusText[status]}
        </span>
      </button>
    </li>
  );
}
