import { useState } from "react";
import Icon from "./Icon.jsx";
import SkillTreeMap from "./SkillTreeMap.jsx";

const CATEGORY_ICONS = {
  "web-foundations": "html",
  "styling-layout": "css",
  programming: "javascript",
  frameworks: "react",
  tooling: "git",
};

function CatalogNodeDetails({ node, nodesById }) {
  const prerequisites = node.prerequisiteSkillIds.map((id) => ({
    id,
    title: nodesById.get(id)?.title ?? id,
  }));

  return (
    <aside className="task-panel catalog-task-panel" aria-labelledby="catalog-task-heading">
      <header className="task-header">
        <h2 id="catalog-task-heading">
          <Icon name="flag" />
          學習任務
        </h2>
        <p className="task-node-id">{node.skillId}</p>
      </header>
      <section className="task-content" aria-labelledby="catalog-task-title">
        <Icon name={CATEGORY_ICONS[node.categoryId] ?? "map"} className="task-icon" />
        <h3 id="catalog-task-title">{node.title}</h3>
        <p className="task-description">{node.description}</p>
        <ul className="task-tags">
          <li>{node.categoryName}</li>
          <li>位置 {node.position.x}, {node.position.y}</li>
        </ul>
        <dl className="task-meta">
          <div>
            <dt>前置技能</dt>
            <dd>{prerequisites.length ? `${prerequisites.length} 個` : "無"}</dd>
          </div>
          <div>
            <dt>目錄版本</dt>
            <dd>{node.catalogVersion}</dd>
          </div>
        </dl>
        <h4>先修關係</h4>
        {prerequisites.length ? (
          <ul className="catalog-prerequisites">
            {prerequisites.map(({ id, title }) => (
              <li key={id}>{title}</li>
            ))}
          </ul>
        ) : (
          <p className="catalog-detail-empty">這個節點沒有前置技能。</p>
        )}
        <h4>學習內容</h4>
        {node.learningItems.length ? (
          <ul className="task-objectives">
            {node.learningItems.map((item) => <li key={item}>{item}</li>)}
          </ul>
        ) : (
          <p className="catalog-detail-empty">目前尚無學習內容。</p>
        )}
      </section>
      <footer className="task-footer catalog-task-footer">
        <span className="catalog-progress-label">節點完成度</span>
        <strong className="catalog-progress-value">—</strong>
        <div
          className="catalog-progress-track"
          role="img"
          aria-label="節點完成度尚未提供"
        />
        <button type="button" className="start-learning" disabled>
          ▶ 開始學習
        </button>
        <button type="button" className="history-button" disabled>
          <span aria-hidden="true">◷</span>
          歷史紀錄
        </button>
        <p className="task-note">
          目前可查看技能內容；學習與歷史紀錄功能尚未開放。
        </p>
      </footer>
    </aside>
  );
}

export default function CatalogSkillMap({ catalog, nodes }) {
  const [selectedId, setSelectedId] = useState(null);
  const [view, setView] = useState("route");
  const nodesById = new Map(nodes.map((node) => [node.skillId, node]));
  const selectedNode = nodesById.get(selectedId) ?? nodes[0];
  const groups = catalog.categories.map((category) => ({
    category,
    nodes: nodes
      .filter((node) => node.categoryId === category.id)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)),
  }));
  const activeGroup = groups.find((group) => group.category.id === selectedNode.categoryId);
  const activeGroupIndex = groups.indexOf(activeGroup) + 1;
  const relationCount = nodes.reduce(
    (count, node) => count + new Set(node.prerequisiteSkillIds).size,
    0,
  );

  function selectCategory(group) {
    if (!group.nodes.length) return;
    setSelectedId(group.nodes[0].skillId);
    setView("route");
  }

  return (
    <>
      <nav className="skill-selector catalog-skill-selector" aria-label="選擇學習技能分類">
        <ul className="skill-list catalog-skill-list">
          {groups.map((group) => (
            <li className="skill-item" key={group.category.id}>
              <button
                className="skill-card catalog-skill-card"
                type="button"
                aria-pressed={selectedNode.categoryId === group.category.id}
                disabled={!group.nodes.length}
                onClick={() => selectCategory(group)}
              >
                <Icon name={CATEGORY_ICONS[group.category.id] ?? "map"} className="skill-icon" />
                <span className="skill-card-text">
                  <strong>{group.category.name}</strong>
                  <span>探索{group.category.name}的學習內容</span>
                  <span>{group.nodes.length} 個技能節點</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="learning-layout catalog-learning-layout">
        <section className="learning-map catalog-learning-map" aria-labelledby="catalog-map-title">
          <header className="map-header">
            <div className="map-intro">
              <p>{activeGroup.category.name.toUpperCase()} LEARNING MAP</p>
              <h2 id="catalog-map-title">
                <Icon name={CATEGORY_ICONS[activeGroup.category.id] ?? "map"} className="map-icon" />
                {activeGroup.category.name} 學習地圖
              </h2>
              <p>依技能目錄查看節點與先修條件，選取節點可閱讀學習內容。</p>
            </div>
            <dl className="map-stats">
              <div><dt>目前分類</dt><dd>{activeGroupIndex} / {groups.length}</dd></div>
              <div><dt>分類節點</dt><dd>{activeGroup.nodes.length} / {nodes.length}</dd></div>
              <div><dt>先修關係</dt><dd>{relationCount}</dd></div>
              <div><dt>目錄版本</dt><dd>{catalog.catalogVersion}</dd></div>
            </dl>
          </header>
          <div className="map-toolbar">
            <p><Icon name="map" />學習路線：{activeGroup.category.name}</p>
            <div className="view-switch" role="group" aria-label="地圖檢視方式">
              <button type="button" aria-pressed={view === "route"} onClick={() => setView("route")}>地圖總覽</button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>節點清單</button>
              <button type="button" aria-pressed={view === "coordinates"} onClick={() => setView("coordinates")}>座標地圖</button>
            </div>
          </div>
          {view !== "coordinates" ? (
            <div className={`map-viewport catalog-route-viewport${view === "list" ? " map-list" : ""}`} role="region" aria-label={`${activeGroup.category.name}學習節點路線`} tabIndex={0}>
              <div className="skill-path catalog-route" key={activeGroup.category.id}>
                  <section className="catalog-route-group" aria-labelledby={`catalog-group-${activeGroup.category.id}`}>
                    <header className="unit-header">
                      <p>CATEGORY {String(activeGroupIndex).padStart(2, "0")}</p>
                      <h3 id={`catalog-group-${activeGroup.category.id}`}>{activeGroup.category.name}</h3>
                      <p>{activeGroup.nodes.length} 個節點</p>
                    </header>
                    <ol className="node-list catalog-route-nodes">
                      {activeGroup.nodes.map((node, index) => {
                        const next = activeGroup.nodes[index + 1];
                        const connectsToNext = next?.prerequisiteSkillIds.includes(node.skillId);
                        return (
                          <li className={`skill-node catalog-route-node${connectsToNext ? " has-next-link" : ""}`} key={node.skillId}>
                            <button type="button" className="node-button" aria-pressed={selectedNode.skillId === node.skillId} onClick={() => setSelectedId(node.skillId)}>
                              <span className="node-icon"><Icon name={CATEGORY_ICONS[node.categoryId] ?? "map"} /></span>
                              <span className="node-title">{node.title}</span>
                              <span className="node-stars">{node.categoryName}</span>
                              <span className="node-status">{node.prerequisiteSkillIds.length ? `${node.prerequisiteSkillIds.length} 個先修技能` : "起始節點"}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
              </div>
            </div>
          ) : (
            <div className="catalog-coordinate-map">
              <SkillTreeMap nodes={nodes} selectedId={selectedNode.skillId} onSelect={setSelectedId} />
            </div>
          )}
          <p className="catalog-map-footer">節點與先修條件來自技能目錄；座標地圖呈現所有分類的實際位置及連線。</p>
        </section>
        <CatalogNodeDetails node={selectedNode} nodesById={nodesById} />
      </div>
    </>
  );
}
