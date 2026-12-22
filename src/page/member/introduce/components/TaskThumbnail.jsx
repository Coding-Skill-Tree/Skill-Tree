// 「闖關學習」卡片的示意圖：一張任務卡（語言標籤、關卡編號、標題、說明、標籤），內容是固定的示範資料。
function TaskThumbnail({ label }) {
  return (
    <div className="feature-thumbnail" role="img" aria-label={label}>
      <div className="feature-thumbnail-card">
        <p className="feature-thumbnail-row">
          <span className="task-quest-badge">JS</span>
          <span className="feature-thumbnail-label task-quest-id">QUEST J01</span>
        </p>
        <strong className="task-quest-title">認識 JavaScript</strong>
        <p className="feature-thumbnail-text">本節重點學習變數宣告、型別與 console.log 執行方式。</p>
        <p className="task-quest-tags">
          <span className="tone-primary">let / const</span>
          <span className="tone-info">+100 EXP</span>
        </p>
      </div>
    </div>
  );
}

export default TaskThumbnail;
