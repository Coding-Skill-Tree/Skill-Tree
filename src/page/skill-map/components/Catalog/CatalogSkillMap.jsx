import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { getMemberProgress } from "../../../../services/progress.js";
import { useMember } from "../../../shared-components/memberContext.js";
import { CATEGORY_ICONS } from "../../lib/catalogMap.js";
import { groupSkillNodesByUnit } from "../../lib/skillNodes.js";
import {
  clearSkillMapReturn,
  rememberSkillMapReturn,
  resolveSkillMapSelection,
} from "../../lib/skillMapReturn.js";
import CatalogNodeDetails from "./CatalogNodeDetails.jsx";
import CatalogRouteGroup from "./CatalogRouteGroup.jsx";
import CatalogSkillTree from "./CatalogSkillTree.jsx";
import CatalogMobileSkillTree from "./CatalogMobileSkillTree.jsx";
import Icon from "../Icon.jsx";
import SkillHistoryModal from "../SkillHistoryModal.jsx";
import SkillSelector from "../SkillSelector.jsx";
import SkillUnlockNotification from "../SkillUnlockNotification.jsx";

const PROGRESS_REQUEST_TIMEOUT_MS = 12000;
const CAMPFIRE_QUOTES = [
  "「不必一次點亮整片森林，今天只要先學會一個新標籤，營火就會為你亮著。」",
  "「每個資深工程師，都曾經卡在第一個 CSS 置中任務里。喝口熱茶再試一次！」",
  "「Console 裡的紅色錯誤訊息不是失敗，而是魔法書給你的線索。」",
  "「把大魔王拆成小關卡，每次推進 100 EXP，很快就能滿級轉職。」",
];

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
    summary: `${completed ?? "—"} / ${total} 關卡 · ${percent ?? "—"}%`,
    summaryLabel:
      completed === null ? `共 ${total} 個關卡，學習進度尚未取得` : undefined,
  };
}

export default function CatalogSkillMap({
  catalog,
  nodes,
  memberStats,
  onRetryCatalog,
}) {
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  const notification = state?.newlyUnlockedSkills;
  const [unlockedSkills, setUnlockedSkills] = useState(() =>
    Array.isArray(notification) ? notification : [],
  );
  const { memberDataRevision, user } = useMember();
  const memberId = user?.userId;
  const { catalogVersion } = catalog;
  const [selectedId, setSelectedId] = useState(() =>
    resolveSkillMapSelection(nodes, search, memberId),
  );
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [view, setView] = useState("route");
  const mapRef = useRef(null);
  const taskPanelRef = useRef(null);
  const [progress, setProgress] = useState({ completedSkillIds: null });
  const [progressRequest, setProgressRequest] = useState(0);
  const [historyNode, setHistoryNode] = useState(null);

  useEffect(() => {
    // Consume after mounting so React's repeated initializer reads are safe.
    clearSkillMapReturn(memberId);
  }, [memberId]);

  function retryProgress() {
    setProgressRequest((request) => request + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    function settle(status, completedSkillIds = null) {
      setProgress({
        status,
        completedSkillIds,
        catalogVersion,
        memberDataRevision,
        progressRequest,
      });
    }
    const timeoutId = window.setTimeout(() => {
      controller.abort();
      settle("error");
    }, PROGRESS_REQUEST_TIMEOUT_MS);

    getMemberProgress({ signal: controller.signal })
      .then((snapshot) => {
        if (controller.signal.aborted) return;
        const { catalogVersion: snapshotVersion, completedSkillIds: ids } =
          snapshot ?? {};
        if (
          !["string", "number"].includes(typeof snapshotVersion) ||
          !Array.isArray(ids) ||
          !ids.every((id) => typeof id === "string")
        ) {
          settle("error");
          return;
        }
        if (String(snapshotVersion) !== String(catalogVersion)) {
          settle("version-mismatch");
          return;
        }
        settle("ready", new Set(ids));
      })
      .catch(() => {
        if (!controller.signal.aborted) settle("error");
      })
      .finally(() => window.clearTimeout(timeoutId));

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [catalogVersion, memberDataRevision, progressRequest]);

  const { completedSkillIds } = progress;
  const progressStatus =
    progress.catalogVersion === catalogVersion &&
    progress.memberDataRevision === memberDataRevision &&
    progress.progressRequest === progressRequest
      ? progress.status
      : "loading";

  useEffect(() => {
    if (notification && progressStatus === "ready") {
      // Consume the navigation payload before refresh or browser history can replay it.
      navigate({ pathname, search, hash }, { replace: true, state: null });
    }
  }, [notification, progressStatus, navigate, pathname, search, hash]);

  const versionMismatch = progressStatus === "version-mismatch";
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
  const routeCount = populatedGroups.length;
  const totalProgress = getCatalogProgress(nodes, completedSkillIds);
  const allSkillsCard = {
    id: null,
    name: "全部技能",
    description: `${routeCount}大路線`,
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
  const showSkillTree = showAllSkills && view === "route";
  const categoryName = activeGroup.category.name;
  const mapTitle = showAllSkills ? "全部技能" : `${categoryName} 學習地圖`;
  const mapDescription = showAllSkills
    ? `${routeCount} 大路線 · ${visibleProgress.total} 個關卡`
    : activeGroup.category.goal?.trim() ||
      activeGroup.category.description?.trim() ||
      `探索${categoryName}的學習內容。`;
  const mapIcon = showAllSkills
    ? "map"
    : (CATEGORY_ICONS[activeGroup.category.id] ?? "map");
  const campfireQuote =
    CAMPFIRE_QUOTES[
      showAllSkills ? 0 : groups.indexOf(activeGroup) % CAMPFIRE_QUOTES.length
    ];

  function selectCategory(categoryId) {
    if (categoryId === null) {
      if (!showAllSkills) {
        setShowAllSkills(true);
        setView("route");
      }
      return;
    }
    const group = groups.find(({ category }) => category.id === categoryId);
    if (!group?.nodes.length) return;
    setShowAllSkills(false);
    setSelectedId(group.nodes[0].skillId);
    setView("route");
  }

  function selectTreeNode(skillId) {
    setSelectedId(skillId);
    const map = mapRef.current;
    const details = taskPanelRef.current;
    if (map && details && details.getBoundingClientRect().top >= map.getBoundingClientRect().bottom) {
      details.focus({ preventScroll: true });
      details.scrollIntoView({ block: "start" });
    }
  }

  return (
    <>
      <section className="catalog-hero" data-track={mapIcon} aria-labelledby="catalog-hero-title">
        <div className="catalog-hero-content">
          <h2 id="catalog-hero-title">
            {showAllSkills ? mapTitle : categoryName}
          </h2>
          <p>{mapDescription}</p>
        </div>
      </section>
      {progressStatus === "loading" && (
        <p className="catalog-notice" role="status">
          技能進度載入中…
        </p>
      )}
      {(progressStatus === "error" || versionMismatch) && (
        <div className="catalog-notice catalog-notice-error">
          <span role="alert">
            {versionMismatch
              ? "技能進度與目前技能樹的版本不符，請重新載入。"
              : "無法載入技能進度，請稍後重試。"}
          </span>
          <button
            type="button"
            onClick={versionMismatch ? onRetryCatalog : retryProgress}
          >
            {versionMismatch ? "重新載入技能樹與進度" : "重試載入進度"}
          </button>
        </div>
      )}
      <SkillSelector
        skills={[allSkillsCard, ...categoryCards]}
        activeSkill={showAllSkills ? null : selectedNode.categoryId}
        onSelect={selectCategory}
        className="catalog-skill-selector"
        label="選擇學習技能分類"
        controls="catalog-map"
      />
      <div className={`learning-layout catalog-learning-layout${showSkillTree ? " has-catalog-tree" : ""}`}>
        <section
          id="catalog-map"
          className="learning-map catalog-learning-map"
          aria-labelledby="catalog-map-title"
          ref={mapRef}
        >
          <header className="map-header">
            <div className="map-intro">
              {!showAllSkills && (
                <p>{categoryName.toUpperCase()} LEARNING MAP</p>
              )}
              <h2 id="catalog-map-title" tabIndex={-1}>
                <Icon name={mapIcon} className="map-icon" />
                {mapTitle}
              </h2>
              <p>{mapDescription}</p>
              {showSkillTree && <p className="catalog-tree-mobile-help">點選技能，查看關卡。</p>}
            </div>
            {showSkillTree && (
              <p className="catalog-tree-mobile-count">
                {visibleProgress.completed ?? "—"} / {visibleProgress.total} 關卡
              </p>
            )}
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
                <dt>已完成關卡</dt>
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
          {showSkillTree && (
            <div className="catalog-tree-legend" aria-label="路線圖例">
              <span className="is-suggested">建議學習順序</span>
              <span>路徑已解鎖</span>
              <span className="is-locked">尚未解鎖</span>
            </div>
          )}
          <div
            key={showAllSkills ? "all" : `category:${activeGroup.category.id}`}
            className={`map-viewport catalog-route-viewport${view === "list" ? " map-list" : ""}${showSkillTree ? " catalog-tree-viewport" : ""}`}
            role="region"
            aria-label={`${mapTitle}關卡`}
            aria-describedby={showSkillTree ? "catalog-route-note" : undefined}
            tabIndex={0}
          >
            {showSkillTree ? (
              <>
                <p className="catalog-tree-scroll-hint">左右捲動可查看完整分支。</p>
                <CatalogSkillTree
                  groups={visibleGroups}
                  selectedId={selectedNode.skillId}
                  onSelectNode={selectTreeNode}
                  completedSkillIds={completedSkillIds}
                />
                <CatalogMobileSkillTree
                  groups={visibleGroups}
                  activeCategoryId={activeGroup.category.id}
                  onSelectCategory={(categoryId) => {
                    selectCategory(categoryId);
                    window.requestAnimationFrame(() => mapRef.current?.querySelector("h2")?.focus());
                  }}
                />
              </>
            ) : (
              <div className="skill-path catalog-route">
                {visibleGroups.map((group) => (
                  <CatalogRouteGroup
                    key={group.category.id}
                    group={group}
                    number={groups.indexOf(group) + 1}
                    showCategoryLabel={!showAllSkills}
                    selectedId={selectedNode.skillId}
                    onSelectNode={setSelectedId}
                    completedSkillIds={completedSkillIds}
                  />
                ))}
              </div>
            )}
          </div>
          <p id="catalog-route-note" className="catalog-map-footer">
            {showSkillTree
              ? "箭頭表示建議學習順序。各分類都可從第一關獨立開始。"
              : "關卡位置與先修連線來自正式技能目錄。"}
          </p>
          <div className="catalog-map-progress">
            <label htmlFor="catalog-map-progress">學習進度</label>
            <progress
              id="catalog-map-progress"
              max={100}
              value={visibleProgress.percent ?? undefined}
            />
            <span>
              {visibleProgress.completed ?? "—"} / {visibleProgress.total} 關卡
              ({visibleProgress.percent ?? "—"}%)
            </span>
          </div>
        </section>
        <div className="catalog-task-column" ref={taskPanelRef} tabIndex={showSkillTree ? -1 : undefined}>
          <CatalogNodeDetails
            node={selectedNode}
            nodesById={nodesById}
            completedSkillIds={completedSkillIds}
            onStartLearning={() => {
              rememberSkillMapReturn(memberId, selectedNode.skillId);
              navigate(`/learn/${encodeURIComponent(selectedNode.skillId)}`);
            }}
            onShowHistory={() => setHistoryNode({
              ...selectedNode,
              unit: activeGroup.category.units?.find((unit) => unit.id === selectedNode.unitId),
            })}
          />
          <section
            className="catalog-daily-tip"
            aria-labelledby="catalog-daily-tip-title"
          >
            <header>
              <h2 id="catalog-daily-tip-title">DAILY TIP</h2>
              <Icon name="fire" />
            </header>
            <p>{campfireQuote}</p>
          </section>
        </div>
      </div>
      {historyNode && (
        <SkillHistoryModal
          key={historyNode.skillId}
          skillId={historyNode.skillId}
          skillTitle={historyNode.title}
          categoryName={historyNode.categoryName}
          unit={historyNode.unit}
          onClose={() => setHistoryNode(null)}
        />
      )}
      {completedSkillIds !== null && unlockedSkills.length > 0 && (
        <SkillUnlockNotification
          nodes={unlockedSkills}
          onClose={() => setUnlockedSkills([])}
        />
      )}
    </>
  );
}
