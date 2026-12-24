import {
  CATALOG_STATUS_TEXT,
  CATEGORY_ICONS,
  getCatalogNodeStatus,
} from "../../lib/catalogMap.js";
import Icon from "../Icon.jsx";

const NODE_TYPE_LABELS = {
  lesson: "一般節點",
  "unit-challenge": "單元挑戰",
  "final-challenge": "最終挑戰",
};
export default function CatalogNodeDetails({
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
          <li className={`task-status is-${status}`}>
            {CATALOG_STATUS_TEXT[status]}
          </li>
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
