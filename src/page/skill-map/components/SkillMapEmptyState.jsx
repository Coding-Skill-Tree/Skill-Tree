export default function SkillMapEmptyState({ categoryCount, onRetry }) {
  return (
    <section className="catalog-empty" role="status" aria-labelledby="catalog-empty-title">
      <p className="catalog-empty-count">0 個技能節點</p>
      <h2 id="catalog-empty-title">技能目錄目前是空的</h2>
      <p>
        {categoryCount === 0
          ? "目前沒有啟用中的技能分類或節點。"
          : `已有 ${categoryCount} 個分類，但目前沒有啟用中的技能節點。`}
      </p>
      <button type="button" onClick={onRetry}>
        重新載入技能目錄
      </button>
    </section>
  );
}
