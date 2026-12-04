import { getNodeLayout, NODE_HEIGHT, NODE_WIDTH } from "../lib/nodeLayout.js";
import { getNodeRelations } from "../lib/nodeRelations.js";

export default function SkillTreeMap({ nodes, selectedId, onSelect }) {
  const layout = getNodeLayout(nodes);
  const { relations, unresolved } = getNodeRelations(layout);

  return (
    <section className="catalog-nodes" aria-labelledby="catalog-nodes-title">
      <h2 id="catalog-nodes-title">節點與先修路線</h2>
      <p className="catalog-node-hint">
        箭頭由先修技能指向後續技能；可捲動查看所有節點。
      </p>
      <div
        className="catalog-node-viewport"
        role="region"
        aria-label="正式技能節點位置與先修關係"
        tabIndex={0}
      >
        <div
          className="catalog-node-canvas"
          style={{ width: layout.width, height: layout.height }}
        >
          <svg
            className="catalog-relations"
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <marker
                id="catalog-relation-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="8"
                markerHeight="8"
                orient="auto"
              >
                <path className="catalog-relation-arrow" d="M 1 1 L 9 5 L 1 9 Z" />
              </marker>
            </defs>
            {relations.map((relation) => (
              <path
                className="catalog-relation-path"
                d={relation.path}
                key={`${relation.fromId}:${relation.toId}`}
                markerEnd="url(#catalog-relation-arrow)"
              />
            ))}
          </svg>
          <ul className="catalog-node-list">
            {layout.items.map(({ node, left, top }) => (
              <li
                className={`catalog-node${selectedId === node.skillId ? " is-selected" : ""}`}
                data-skill-id={node.skillId}
                data-position-x={node.position.x}
                data-position-y={node.position.y}
                key={node.skillId}
                style={{ left, top, width: NODE_WIDTH, height: NODE_HEIGHT }}
              >
                {onSelect ? (
                  <button
                    className="catalog-node-button"
                    type="button"
                    aria-pressed={selectedId === node.skillId}
                    onClick={() => onSelect(node.skillId)}
                  >
                    <strong>{node.title}</strong>
                    <span className="catalog-node-category">{node.categoryName}</span>
                  </button>
                ) : (
                  <>
                    <strong>{node.title}</strong>
                    <span className="catalog-node-category">{node.categoryName}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {relations.length > 0 && (
        <details className="catalog-relation-details">
          <summary>查看先修關係（{relations.length}）</summary>
          <ul>
            {relations.map((relation) => (
              <li key={`${relation.fromId}:${relation.toId}`}>
                {relation.fromTitle} → {relation.toTitle}
              </li>
            ))}
          </ul>
        </details>
      )}
      {unresolved.length > 0 && (
        <p className="catalog-relation-warning" role="status">
          有 {unresolved.length} 筆先修關係無法對應目前目錄，已略過連線。
        </p>
      )}
    </section>
  );
}
