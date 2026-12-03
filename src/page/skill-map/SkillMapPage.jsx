import { useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "../shared-components/PageHeader.jsx";
import Sidebar from "../shared-components/Sidebar.jsx";
import { ApiRequestError } from "../../services/api.js";
import { getSkillCatalog } from "../../services/skillCatalog.js";
import SkillSelector from "./components/SkillSelector.jsx";
import SkillMap from "./components/SkillMap.jsx";
import TaskPanel from "./components/TaskPanel.jsx";
import LearningDialog from "./components/LearningDialog.jsx";
import { useProgress } from "./hooks/useProgress.js";
import {
  createNodeIndex,
  getAllNodes,
  getNodes,
  getStats,
  getStatus,
  nextNode,
} from "./lib/progress.js";
import "./style/skill-map.css";

// 歷史紀錄視窗由學習紀錄模組提供；尚未整合時顯示提示，不建立假資料。
export default function SkillMapPage({ onShowHistory }) {
  const [catalogState, setCatalogState] = useState({
    status: "loading",
    skills: [],
    catalogVersion: null,
    error: "",
  });
  const [reloadKey, setReloadKey] = useState(0);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef(null);
  const [activeSkill, setActiveSkill] = useState("html");
  const [selectedBySkill, setSelectedBySkill] = useState({});
  const [view, setView] = useState("map");
  const [sessionId, setSessionId] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const [historyNotice, setHistoryNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setCatalogState((previous) => ({ ...previous, status: "loading", error: "" }));
    getSkillCatalog({ signal: controller.signal })
      .then((catalog) => {
        setCatalogState({
          status: "success",
          skills: catalog.skills,
          catalogVersion: catalog.catalogVersion,
          error: "",
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setCatalogState({
          status: "error",
          skills: [],
          catalogVersion: null,
          error:
            error instanceof ApiRequestError
              ? error.message
              : "目前無法載入技能目錄，請稍後重試。",
        });
      });
    return () => controller.abort();
  }, [reloadKey]);

  const skills = catalogState.skills;
  const allNodes = useMemo(() => getAllNodes(skills), [skills]);
  const nodeById = useMemo(() => createNodeIndex(allNodes), [allNodes]);
  const { progress, storageError, start, complete, reset } = useProgress(
    allNodes,
    nodeById,
  );
  const totalStats = getStats(allNodes, progress);
  const resolvedActiveSkill = skills.some((item) => item.id === activeSkill)
    ? activeSkill
    : skills[0]?.id;
  const skill = skills.find((item) => item.id === resolvedActiveSkill);
  const nodes = getNodes(skill);
  const node =
    nodes.find((item) => item.id === selectedBySkill[resolvedActiveSkill]) ??
    nextNode(skill, progress);
  const status = getStatus(node, progress);
  const stats = getStats(nodes, progress);
  const upcoming = nodes[nodes.findIndex((item) => item.id === node?.id) + 1];

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavToggleRef.current?.focus();
  };

  function selectNode(id, bringPanel = false) {
    setSelectedBySkill((previous) => ({
      ...previous,
      [resolvedActiveSkill]: id,
    }));
    if (bringPanel && window.matchMedia("(max-width: 850px)").matches) {
      requestAnimationFrame(() =>
        document
          .getElementById("task-panel")
          ?.scrollIntoView({ block: "nearest" }),
      );
    }
  }

  function openLearning() {
    if (!node || status === "locked") return;
    start(node.id);
    setSessionId(node.id);
  }

  function finishLearning() {
    if (
      !sessionId ||
      getStatus(nodeById.get(sessionId), progress) !== "in-progress"
    ) {
      return;
    }
    const next = nodes[nodes.findIndex((item) => item.id === sessionId) + 1];
    complete(sessionId);
    setSelectedBySkill((previous) => ({
      ...previous,
      [resolvedActiveSkill]: next?.id ?? sessionId,
    }));
    setSessionId(null);
    setAnnouncement(`${sessionId} 示範完成，學習進度已更新。`);
  }

  function resetDemo() {
    if (window.confirm("確定清除本裝置的全部示範學習紀錄？")) {
      reset();
      setSelectedBySkill({});
      setSessionId(null);
      setAnnouncement("示範進度已清除。");
    }
  }

  return (
    <div className="skill-map-page app-layout">
      <Sidebar
        user={{
          name: "前端學習者",
          avatar: "ST",
          level: totalStats.level,
          xp: totalStats.xp,
        }}
        isMobileNavOpen={isMobileNavOpen}
        onCloseMobileNav={closeMobileNav}
      />
      <main className="main-content" id="main-content">
        <PageHeader
          title="技能樹地圖與節點資料呈現"
          description="查看技能分類、節點位置與前置關係。"
          eyebrow="SKILL MAP"
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          mobileNavToggleRef={mobileNavToggleRef}
        />

        {catalogState.status === "loading" && (
          <section className="catalog-state" role="status" aria-live="polite">
            <h2>正在載入技能目錄</h2>
            <p>正在讀取最新的技能分類與節點資料。</p>
          </section>
        )}

        {catalogState.status === "error" && (
          <section className="catalog-state" role="alert">
            <h2>技能目錄載入失敗</h2>
            <p>{catalogState.error}</p>
            <button
              type="button"
              className="start-learning"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              重新載入
            </button>
          </section>
        )}

        {catalogState.status === "success" && skills.length === 0 && (
          <section className="catalog-state" role="status">
            <h2>目前沒有技能節點</h2>
            <p>技能目錄目前是空的，新增正式目錄資料後就會顯示在這裡。</p>
          </section>
        )}

        {catalogState.status === "success" && skills.length > 0 && (
          <>
            <p className="demo-banner">
              技能目錄由伺服器提供 · 目錄版本 {catalogState.catalogVersion ?? "—"} ·
              學習進度為本機示範資料
            </p>
            {storageError && (
              <p className="storage-warning" role="alert">
                瀏覽器儲存空間無法寫入，重新整理可能遺失示範進度。
              </p>
            )}
            <SkillSelector
              skills={skills}
              activeSkill={resolvedActiveSkill}
              progress={progress}
              onSelect={setActiveSkill}
            />
            {historyNotice && (
              <p className="integration-notice" role="status">
                {historyNotice}
              </p>
            )}
            {skill && node && (
              <div className="learning-layout">
                <div className="learning-maps">
                  <SkillMap
                    key={skill.id}
                    skill={skill}
                    stats={stats}
                    progress={progress}
                    nodeById={nodeById}
                    selectedId={node.id}
                    onSelect={(id) => selectNode(id, true)}
                    view={view}
                    onViewChange={setView}
                    onReset={resetDemo}
                  />
                </div>
                <TaskPanel
                  skill={skill}
                  node={node}
                  status={status}
                  nodeById={nodeById}
                  onStart={openLearning}
                  hasNext={Boolean(upcoming)}
                  onNext={() => upcoming && selectNode(upcoming.id)}
                  onShowHistory={(id) => {
                    if (onShowHistory) onShowHistory(id);
                    else {
                      setHistoryNotice(
                        `已選擇 ${id}：歷史紀錄視窗待與學習紀錄模組整合。`,
                      );
                    }
                  }}
                />
              </div>
            )}
            <p className="sr-only" role="status">
              {announcement}
            </p>
            {sessionId && (
              <LearningDialog
                key={sessionId}
                node={nodeById.get(sessionId)}
                completed={progress[sessionId] === "completed"}
                onClose={() => setSessionId(null)}
                onComplete={finishLearning}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
