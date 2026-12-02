import SkillNode from "./SkillNode.jsx";
import { getPrerequisiteIds, getStatus } from "../lib/progress.js";

export default function SkillUnit({
  unit,
  skillId,
  progress,
  nodeById,
  selectedId,
  onSelect,
}) {
  const completed = unit.nodes.filter(
    (node) => getStatus(node, progress) === "completed",
  ).length;

  return (
    <section
      className="skill-unit"
      data-unit={unit.id}
      aria-labelledby={`unit-${skillId}-${unit.id}`}
    >
      <header className="unit-header">
        <p>UNIT {unit.id}</p>
        <h3 id={`unit-${skillId}-${unit.id}`}>{unit.title}</h3>
        <p>
          {completed} / {unit.nodes.length} 節點
        </p>
      </header>
      <ol className="node-list">
        {unit.nodes.map((node, index) => {
          const followingNode = unit.nodes[index + 1];
          const connectsToNext =
            followingNode && getPrerequisiteIds(followingNode).includes(node.id);
          return (
            <SkillNode
              key={node.id}
              node={node}
              nodeById={nodeById}
              status={getStatus(node, progress)}
              selected={selectedId === node.id}
              connectsToNext={Boolean(connectsToNext)}
              onSelect={onSelect}
            />
          );
        })}
      </ol>
    </section>
  );
}
