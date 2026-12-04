import { useEffect, useState } from "react";
import { apiRequest } from "../../../services/api.js";
import { skills as demoSkills } from "../data/skills.js";
import { statusText } from "../lib/progress.js";
import Icon from "./Icon.jsx";
import SkillSelector from "./SkillSelector.jsx";

const CATEGORY_ICONS = {
  html: "html",
  css: "css",
  javascript: "javascript",
  react: "react",
  git: "git",
  "web-foundations": "html",
  "styling-layout": "css",
  programming: "javascript",
  frameworks: "react",
  tooling: "git",
};
const DEMO_SKILLS_BY_ID = new Map(demoSkills.map((skill) => [skill.id, skill]));
const CATALOG_STATUS_TEXT = { ...statusText, available: "可查看" };

function getCatalogNodeStatus(node, completedSkillIds) {
  if (completedSkillIds?.has(node.skillId)) return "completed";
  const meetsPrerequisites = node.prerequisiteSkillIds.every((id) => completedSkillIds?.has(id));
  return meetsPrerequisites ? "available" : "locked";
}

function CatalogNodeDetails({ node, nodesById, completedSkillIds }) {
  const prerequisites = node.prerequisiteSkillIds.map((id) => ({
    id,
    title: nodesById.get(id)?.title ?? id,
  }));
  const status = getCatalogNodeStatus(node, completedSkillIds);
  const description = node.description.trim();
  const displayDescription = !description
    ? "目前尚無節點說明。"
    : /[。！？.!?]$/.test(description)
      ? description
      : `本節點的學習範圍：${description}。`;
  const progressPercent = completedSkillIds ? (status === "completed" ? 100 : 0) : null;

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
        <p className="task-description">{displayDescription}</p>
        <ul className="task-tags">
          <li>{node.categoryName}</li>
          <li>學習節點</li>
          <li>{CATALOG_STATUS_TEXT[status]}</li>
        </ul>
        <dl className="task-meta">
          <div>
            <dt>前置條件</dt>
            <dd>{prerequisites.length
              ? prerequisites.map(({ id, title }) => `${id} ${title}`).join("、")
              : "無"}</dd>
          </div>
          <div>
            <dt>示範獎勵</dt>
            <dd>— XP</dd>
          </div>
          <div><dt>預計時間</dt><dd>待題庫確認</dd></div>
        </dl>
        <h4>學習目標／題庫範圍</h4>
        {node.learningItems.length ? (
          <ul className="task-objectives">
            {node.learningItems.map((item) => <li key={item}>{item}</li>)}
          </ul>
        ) : (
          <p className="catalog-detail-empty">目前尚無學習目標。</p>
        )}
      </section>
      <footer className="task-footer catalog-task-footer">
        <label htmlFor="catalog-task-progress">節點完成度</label>
        <progress id="catalog-task-progress" max={100} value={progressPercent ?? 0} />
        <span>{progressPercent ?? "—"}%</span>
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
  const [completedSkillIds, setCompletedSkillIds] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/progress", { signal: controller.signal })
      .then((progress) => {
        if (controller.signal.aborted) return;
        if (
          String(progress?.catalogVersion) !== String(catalog.catalogVersion)
          || !Array.isArray(progress.completedSkillIds)
          || !progress.completedSkillIds.every((id) => typeof id === "string")
        ) return;
        setCompletedSkillIds(new Set(progress.completedSkillIds));
      })
      .catch(() => {
        // Guests and unavailable progress services keep the map readable.
      });
    return () => controller.abort();
  }, [catalog.catalogVersion]);

  const nodesById = new Map(nodes.map((node) => [node.skillId, node]));
  const selectedNode = nodesById.get(selectedId) ?? nodes[0];
  const groups = catalog.categories.map((category) => ({
    category,
    nodes: nodes
      .filter((node) => node.categoryId === category.id)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)),
  }));
  const categoryCards = groups.map(({ category, nodes: categoryNodes }) => {
    const completed = categoryNodes.filter((node) => completedSkillIds?.has(node.skillId)).length;
    const percent = categoryNodes.length ? Math.round(completed / categoryNodes.length * 100) : 0;
    return {
      id: category.id,
      name: category.name,
      description: DEMO_SKILLS_BY_ID.get(category.id)?.description ?? category.description?.trim() ?? `探索${category.name}的學習內容`,
      summary: `${completedSkillIds ? completed : "—"} / ${categoryNodes.length} 節點 · ${completedSkillIds ? percent : "—"}%`,
      summaryLabel: completedSkillIds ? undefined : `共 ${categoryNodes.length} 個節點，學習進度尚未取得`,
      iconName: CATEGORY_ICONS[category.id] ?? "map",
      disabled: categoryNodes.length === 0,
    };
  });
  const activeGroup = groups.find((group) => group.category.id === selectedNode.categoryId);
  const activeGroupIndex = groups.indexOf(activeGroup) + 1;
  const activeCompleted = activeGroup.nodes.filter((node) => completedSkillIds?.has(node.skillId)).length;
  const activePercent = activeGroup.nodes.length
    ? Math.round(activeCompleted / activeGroup.nodes.length * 100)
    : 0;
  function selectCategory(categoryId) {
    const group = groups.find(({ category }) => category.id === categoryId);
    if (!group?.nodes.length) return;
    setSelectedId(group.nodes[0].skillId);
    setView("route");
  }

  return (
    <>
      <SkillSelector
        skills={categoryCards}
        activeSkill={selectedNode.categoryId}
        onSelect={selectCategory}
        className="catalog-skill-selector"
        label="選擇學習技能分類"
      />
      <div className="learning-layout catalog-learning-layout">
        <section className="learning-map catalog-learning-map" aria-labelledby="catalog-map-title">
          <header className="map-header">
            <div className="map-intro">
              <p>{activeGroup.category.name.toUpperCase()} LEARNING MAP</p>
              <h2 id="catalog-map-title">
                <Icon name={CATEGORY_ICONS[activeGroup.category.id] ?? "map"} className="map-icon" />
                {activeGroup.category.name} 學習地圖
              </h2>
              <p>{DEMO_SKILLS_BY_ID.get(activeGroup.category.id)?.goal ?? activeGroup.category.description?.trim() ?? `探索${activeGroup.category.name}的學習內容。`}</p>
            </div>
            <dl className="map-stats">
              <div><dt>目前等級</dt><dd>Lv. —</dd></div>
              <div><dt>已完成節點</dt><dd>{completedSkillIds ? activeCompleted : "—"} / {activeGroup.nodes.length}</dd></div>
              <div><dt>總獲得經驗</dt><dd>— XP</dd></div>
              <div><dt>學習進度</dt><dd>{completedSkillIds ? activePercent : "—"}%</dd></div>
            </dl>
          </header>
          <div className="map-toolbar">
            <p><Icon name="map" />學習路線：{activeGroup.category.name}</p>
            <div className="view-switch" role="group" aria-label="地圖檢視方式">
              <button type="button" aria-pressed={view === "route"} onClick={() => setView("route")}>地圖總覽</button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>節點清單</button>
            </div>
          </div>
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
                    const horizontalStep = connectsToNext ? next.position.x - node.position.x : 0;
                    const nodeNumber = node.skillId.match(/^[A-Z](\d{2})$/u)?.[1]
                      ?? String(index + 1).padStart(2, "0");
                    const status = getCatalogNodeStatus(node, completedSkillIds);
                    return (
                      <li
                        className={`skill-node catalog-route-node is-${status}${connectsToNext ? " has-map-edge" : ""}`}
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
                        <button type="button" className="node-button" aria-pressed={selectedNode.skillId === node.skillId} onClick={() => setSelectedId(node.skillId)}>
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
              </section>
            </div>
          </div>
          <p className="catalog-map-footer">節點位置與先修連線來自正式技能目錄。</p>
        </section>
        <CatalogNodeDetails node={selectedNode} nodesById={nodesById} completedSkillIds={completedSkillIds} />
      </div>
    </>
  );
}
