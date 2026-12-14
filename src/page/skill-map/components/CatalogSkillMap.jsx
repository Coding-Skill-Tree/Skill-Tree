import { Fragment, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { apiRequest } from "../../../services/api.js";
import { subscribeToMemberStateUpdated } from "../../../services/memberStateEvents.js";
import { useMemberXp } from "../../shared-components/sidebar/useMemberXp.js";
import { groupSkillNodesByUnit } from "../lib/skillNodes.js";
import Icon from "./Icon.jsx";
import SkillHistoryModal from "./SkillHistoryModal.jsx";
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
const NODE_TYPE_LABELS = {
  lesson: "一般節點",
  "unit-challenge": "單元挑戰",
  "final-challenge": "最終挑戰",
};
const CATALOG_STATUS_TEXT = {
  locked: "尚未解鎖",
  available: "可查看",
  "in-progress": "進行中",
  completed: "已完成",
};

function getCatalogNodeStatus(node, completedSkillIds) {
  if (completedSkillIds?.has(node.skillId)) return "completed";
  const meetsPrerequisites = node.prerequisiteSkillIds.every((id) =>
    completedSkillIds?.has(id),
  );
  return meetsPrerequisites ? "available" : "locked";
}

function getCatalogProgress(nodes, completedSkillIds) {
  const total = nodes.length;
  if (!completedSkillIds) return { total, completed: null, percent: null };
  const completed = nodes.filter((node) =>
    completedSkillIds.has(node.skillId),
  ).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percent };
}

function getCatalogCardSummary({ total, completed, percent }) {
  return {
    summary: `${completed ?? "—"} / ${total} 節點 · ${percent ?? "—"}%`,
    summaryLabel:
      completed === null ? `共 ${total} 個節點，學習進度尚未取得` : undefined,
  };
}

function CatalogNodeDetails({
  node,
  nodesById,
  completedSkillIds,
  onStartLearning,
  onShowHistory,
}) {
  const prerequisites = node.prerequisiteSkillIds.map((id) => ({
    id,
    title: nodesById.get(id)?.title ?? id,
  }));
  const status = getCatalogNodeStatus(node, completedSkillIds);
  const hasQuestionCounts =
    Number.isSafeInteger(node.availableQuestionCount) &&
    Number.isSafeInteger(node.requiredQuestionCount);
  const hasEnoughQuestions =
    !hasQuestionCounts ||
    node.availableQuestionCount >= node.requiredQuestionCount;
  const cannotStart = status === "locked" || !hasEnoughQuestions;
  const description = node.description.trim();
  const displayDescription = !description
    ? "目前尚無節點說明。"
    : /[。！？.!?]$/.test(description)
      ? description
      : `本節點的學習範圍：${description}。`;
  const progressPercent = completedSkillIds
    ? status === "completed"
      ? 100
      : 0
    : null;

  return (
    <aside
      className="task-panel catalog-task-panel"
      aria-labelledby="catalog-task-heading"
    >
      <header className="task-header">
        <h2 id="catalog-task-heading">
          <Icon name="flag" />
          學習任務
        </h2>
        <p className="task-node-id">{node.skillId}</p>
      </header>
      <section className="task-content" aria-labelledby="catalog-task-title">
        <Icon
          name={CATEGORY_ICONS[node.categoryId] ?? "map"}
          className="task-icon"
        />
        <h3 id="catalog-task-title">{node.title}</h3>
        <p className="task-description">{displayDescription}</p>
        <ul className="task-tags">
          <li>{node.categoryName}</li>
          <li>{NODE_TYPE_LABELS[node.nodeType] ?? "學習節點"}</li>
          <li>{CATALOG_STATUS_TEXT[status]}</li>
        </ul>
        <dl className="task-meta">
          <div>
            <dt>前置條件</dt>
            <dd>
              {prerequisites.length
                ? prerequisites
                    .map(({ id, title }) => `${id} ${title}`)
                    .join("、")
                : "無"}
            </dd>
          </div>
          <div>
            <dt>首次通過獎勵</dt>
            <dd>
              {Number.isSafeInteger(node.firstPassXp)
                ? `${node.firstPassXp} XP`
                : "— XP"}
            </dd>
          </div>
          <div>
            <dt>題庫可用題數</dt>
            <dd>
              {hasQuestionCounts
                ? `${node.availableQuestionCount} 題`
                : "載入中"}
            </dd>
          </div>
        </dl>
        <h4>學習目標／題庫範圍</h4>
        {node.learningItems.length ? (
          <ul className="task-objectives">
            {node.learningItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="catalog-detail-empty">目前尚無學習目標。</p>
        )}
      </section>
      <footer className="task-footer catalog-task-footer">
        <label htmlFor="catalog-task-progress">節點完成度</label>
        <progress
          id="catalog-task-progress"
          max={100}
          value={progressPercent ?? 0}
        />
        <span>{progressPercent ?? "—"}%</span>
        <button
          type="button"
          className="start-learning"
          disabled={cannotStart}
          onClick={onStartLearning}
        >
          {status === "locked"
            ? "尚未解鎖"
            : !hasEnoughQuestions
              ? "題庫準備中"
              : status === "completed"
                ? "再次學習"
                : "▶ 開始學習"}
        </button>
        <button
          type="button"
          className="history-button"
          aria-haspopup="dialog"
          onClick={onShowHistory}
        >
          <span aria-hidden="true">◷</span>
          歷史紀錄
        </button>
        <p className="task-note">
          {status === "locked"
            ? "完成前置技能後即可開啟教學。"
            : !hasEnoughQuestions
              ? `目前可用 ${node.availableQuestionCount} / ${node.requiredQuestionCount} 題，暫時無法開始測驗。`
              : "先查看教學，再開始測驗。"}
        </p>
      </footer>
    </aside>
  );
}

function CatalogUnitNodes({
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
            className={`skill-node catalog-route-node is-${status}${edgeClass}${connectsFromPreviousUnit ? " has-unit-entry" : ""}`}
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

function CatalogRouteGroup({
  group,
  number,
  selectedId,
  onSelectNode,
  completedSkillIds,
}) {
  const { category, nodes, units } = group;
  const unitCount = units.filter((unit) => unit.id !== null).length;

  return (
    <section
      className="catalog-route-group"
      aria-labelledby={`catalog-group-${category.id}`}
    >
      <header className="catalog-category-header">
        <div className="catalog-category-heading">
          <p className="catalog-category-label">
            CATEGORY {String(number).padStart(2, "0")}
          </p>
          <h3 id={`catalog-group-${category.id}`}>{category.name}</h3>
        </div>
        <p className="catalog-category-count">
          {unitCount > 0 && `${unitCount} 個單元 · `}
          {nodes.length} 個節點
        </p>
      </header>
      {units.map((unit, index) => {
        const unitKey = unit.id === null ? "unassigned" : `unit-${unit.id}`;
        const headingId = `catalog-${category.id}-${unitKey}`;
        const unitNodes = (
          <CatalogUnitNodes
            nodes={unit.nodes}
            previousNode={units[index - 1]?.nodes.at(-1)}
            nextNode={units[index + 1]?.nodes[0]}
            selectedId={selectedId}
            onSelectNode={onSelectNode}
            completedSkillIds={completedSkillIds}
          />
        );

        if (unitCount === 0)
          return <Fragment key={unitKey}>{unitNodes}</Fragment>;

        return (
          <section
            key={unitKey}
            className="catalog-route-unit"
            aria-labelledby={headingId}
          >
            <header className="catalog-unit-header">
              <div className="catalog-unit-heading">
                {unit.id !== null && (
                  <p className="catalog-unit-label">
                    單元 {String(unit.sortOrder).padStart(2, "0")}
                  </p>
                )}
                <h4 id={headingId}>{unit.title}</h4>
              </div>
              <p className="catalog-unit-count">{unit.nodes.length} 個節點</p>
            </header>
            {unitNodes}
          </section>
        );
      })}
    </section>
  );
}

export default function CatalogSkillMap({ catalog, nodes }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const memberStats = useMemberXp();
  const [selectedId, setSelectedId] = useState(() => {
    const requestedCategory = new URLSearchParams(search).get("category");
    return (
      nodes.find((node) => node.categoryId === requestedCategory)?.skillId ??
      null
    );
  });
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [view, setView] = useState("route");
  const [completedSkillIds, setCompletedSkillIds] = useState(null);
  const [memberStateRevision, setMemberStateRevision] = useState(0);
  const [historyNode, setHistoryNode] = useState(null);

  useEffect(
    () =>
      subscribeToMemberStateUpdated(() => {
        setMemberStateRevision((revision) => revision + 1);
      }),
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/progress", { signal: controller.signal })
      .then((progress) => {
        if (controller.signal.aborted) return;
        if (
          String(progress?.catalogVersion) !== String(catalog.catalogVersion) ||
          !Array.isArray(progress.completedSkillIds) ||
          !progress.completedSkillIds.every((id) => typeof id === "string")
        )
          return;
        setCompletedSkillIds(new Set(progress.completedSkillIds));
      })
      .catch(() => {
        // Guests and unavailable progress services keep the map readable.
      });
    return () => controller.abort();
  }, [catalog.catalogVersion, memberStateRevision]);

  const nodesById = new Map(nodes.map((node) => [node.skillId, node]));
  const selectedNode = nodesById.get(selectedId) ?? nodes[0];
  const groups = catalog.categories.map((category) => {
    const categoryNodes = nodes
      .filter((node) => node.categoryId === category.id)
      .sort(
        (a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title),
      );
    return {
      category,
      nodes: categoryNodes,
      units: groupSkillNodesByUnit(category.units, categoryNodes),
      progress: getCatalogProgress(categoryNodes, completedSkillIds),
    };
  });
  const populatedGroups = groups.filter((group) => group.nodes.length > 0);
  const totalProgress = getCatalogProgress(nodes, completedSkillIds);
  const allSkillsCard = {
    id: null,
    name: "全部技能",
    description: `${populatedGroups.length} 個分類`,
    iconName: "map",
    ...getCatalogCardSummary(totalProgress),
  };
  const categoryCards = groups.map(({ category, progress }) => ({
    id: category.id,
    name: category.name,
    description:
      category.description?.trim() || `探索${category.name}的學習內容`,
    iconName: CATEGORY_ICONS[category.id] ?? "map",
    disabled: progress.total === 0,
    ...getCatalogCardSummary(progress),
  }));
  const activeGroup = groups.find(
    (group) => group.category.id === selectedNode.categoryId,
  );
  const visibleGroups = showAllSkills ? populatedGroups : [activeGroup];
  const visibleProgress = showAllSkills ? totalProgress : activeGroup.progress;
  const categoryName = activeGroup.category.name;
  const mapTitle = showAllSkills ? "全部技能" : `${categoryName} 學習地圖`;
  const mapIcon = showAllSkills
    ? "map"
    : (CATEGORY_ICONS[activeGroup.category.id] ?? "map");

  function selectCategory(categoryId) {
    if (categoryId === null) {
      if (!showAllSkills) {
        setShowAllSkills(true);
        setView("list");
      }
      return;
    }
    const group = groups.find(({ category }) => category.id === categoryId);
    if (!group?.nodes.length) return;
    setShowAllSkills(false);
    setSelectedId(group.nodes[0].skillId);
    setView("route");
  }

  return (
    <>
      <SkillSelector
        skills={[allSkillsCard, ...categoryCards]}
        activeSkill={showAllSkills ? null : selectedNode.categoryId}
        onSelect={selectCategory}
        className="catalog-skill-selector"
        label="選擇學習技能分類"
        controls="catalog-map"
      />
      <div className="learning-layout catalog-learning-layout">
        <section
          id="catalog-map"
          className="learning-map catalog-learning-map"
          aria-labelledby="catalog-map-title"
        >
          <header className="map-header">
            <div className="map-intro">
              {!showAllSkills && (
                <p>{categoryName.toUpperCase()} LEARNING MAP</p>
              )}
              <h2 id="catalog-map-title">
                <Icon name={mapIcon} className="map-icon" />
                {mapTitle}
              </h2>
              {showAllSkills ? (
                <p>
                  {visibleGroups.length} 個分類 · {visibleProgress.total} 個節點
                </p>
              ) : (
                <p>
                  {activeGroup.category.goal?.trim() ||
                    activeGroup.category.description?.trim() ||
                    `探索${categoryName}的學習內容。`}
                </p>
              )}
            </div>
            <dl className="map-stats">
              <div>
                <dt>目前等級</dt>
                <dd>
                  {memberStats.level === "—"
                    ? "Lv. —"
                    : `Lv. ${memberStats.level}`}
                </dd>
              </div>
              <div>
                <dt>已完成節點</dt>
                <dd>
                  {visibleProgress.completed ?? "—"} / {visibleProgress.total}
                </dd>
              </div>
              <div>
                <dt>總獲得經驗</dt>
                <dd>
                  {typeof memberStats.xp === "number"
                    ? `${memberStats.xp.toLocaleString()} XP`
                    : "— XP"}
                </dd>
              </div>
              <div>
                <dt>學習進度</dt>
                <dd>{visibleProgress.percent ?? "—"}%</dd>
              </div>
            </dl>
          </header>
          <div className="map-toolbar">
            <p>
              <Icon name="map" />
              {showAllSkills ? "依分類瀏覽" : `學習路線：${categoryName}`}
            </p>
            <div className="map-toolbar-controls">
              {!showAllSkills && (
                <button
                  type="button"
                  className="catalog-material-link"
                  onClick={() =>
                    navigate(
                      `/materials/${encodeURIComponent(activeGroup.category.id)}`,
                    )
                  }
                >
                  技能手冊
                </button>
              )}
              <div
                className="view-switch"
                role="group"
                aria-label="地圖檢視方式"
              >
                <button
                  type="button"
                  aria-pressed={view === "route"}
                  onClick={() => setView("route")}
                >
                  地圖模式
                </button>
                <button
                  type="button"
                  aria-pressed={view === "list"}
                  onClick={() => setView("list")}
                >
                  清單模式
                </button>
              </div>
            </div>
          </div>
          <div
            key={showAllSkills ? "all" : `category:${activeGroup.category.id}`}
            className={`map-viewport catalog-route-viewport${view === "list" ? " map-list" : ""}`}
            role="region"
            aria-label={`${mapTitle}節點`}
            tabIndex={0}
          >
            <div className="skill-path catalog-route">
              {visibleGroups.map((group) => (
                <CatalogRouteGroup
                  key={group.category.id}
                  group={group}
                  number={groups.indexOf(group) + 1}
                  selectedId={selectedNode.skillId}
                  onSelectNode={setSelectedId}
                  completedSkillIds={completedSkillIds}
                />
              ))}
            </div>
          </div>
          <p className="catalog-map-footer">
            節點位置與先修連線來自正式技能目錄。
          </p>
        </section>
        <CatalogNodeDetails
          node={selectedNode}
          nodesById={nodesById}
          completedSkillIds={completedSkillIds}
          onStartLearning={() =>
            navigate(`/learn/${encodeURIComponent(selectedNode.skillId)}`)
          }
          onShowHistory={() => setHistoryNode(selectedNode)}
        />
      </div>
      {historyNode && (
        <SkillHistoryModal
          key={historyNode.skillId}
          skillId={historyNode.skillId}
          skillTitle={historyNode.title}
          onClose={() => setHistoryNode(null)}
        />
      )}
    </>
  );
}
