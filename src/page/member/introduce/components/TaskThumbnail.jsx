// 「闖關學習」卡片的示意圖：沿用 skill-map 頁任務面板的 class 與樣式（全部限定在 .skill-map-page 底下），
// 內容是固定的示範資料，和左邊地圖卡的第一個節點對應。
import "../../../skill-map/style/skill-map.css";
import Icon from "../../../skill-map/components/Icon.jsx";

function TaskThumbnail({ label }) {
  return (
    <div className="skill-map-page task-thumbnail" role="img" aria-label={label}>
      <div className="task-panel">
        <header className="task-header">
          <h2>
            <Icon name="flag" />
            學習任務
          </h2>
          <p className="task-node-id">J01</p>
        </header>
        <section className="task-content">
          <Icon name="javascript" className="task-icon" />
          <h3>認識 JavaScript</h3>
          <p className="task-description">本節點的學習範圍：script、console.log、JS 執行方式。</p>
          <ul className="task-tags">
            <li>JavaScript</li>
            <li>學習節點</li>
            <li>可查看</li>
          </ul>
          <dl className="task-meta">
            <div>
              <dt>前置條件</dt>
              <dd>無</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

export default TaskThumbnail;
