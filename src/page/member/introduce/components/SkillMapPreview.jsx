// 介紹頁用的「學習地圖」靜態示意：外觀直接沿用 skill-map 頁的 class 與樣式（樣式全部限定在 .skill-map-page 底下，
// 不會影響介紹頁其他區塊）；資料用 skill-map 的真實課程資料，進度是固定的示範值，不讀取也不寫入任何進度。
import "../../../skill-map/style/skill-map.css";
import Icon from "../../../skill-map/components/Icon.jsx";
import { skills } from "../../../skill-map/data/skills.js";
import { getNodes, getStats, getStatus, nodeById, statusText, xpFor } from "../../../skill-map/lib/progress.js";

const htmlSkill = skills.find((skill) => skill.id === "html");
const htmlNodes = getNodes(htmlSkill);
// 示範進度：H01、H02 已完成，H03 可開始，其餘依前置條件自動是「尚未解鎖」
const DEMO_PROGRESS = { H01: "completed", H02: "completed" };

// 可以學的技能：skill-map 頁上方的技能選擇卡（HTML 為選取狀態）
export function SkillSelectorPreview() {
  return (
    <div className="skill-map-page intro-sm">
      <ul className="skill-list skill-cards-list">
        {skills.map((skill) => (
          <li className="skill-item" key={skill.id}>
            <div className="skill-card" aria-pressed={skill.id === htmlSkill.id}>
              <Icon name={skill.id} className="skill-icon" />
              <span className="skill-card-text">
                <strong>{skill.name}</strong>
                <span>{skill.description}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PreviewNode({ node, status }) {
  const done = status === "completed";
  return (
    <li className={`skill-node is-${status} node-${node.type}`}>
      <div className="node-button">
        <span className="node-icon" aria-hidden="true">
          {done ? "✓" : node.type === "lesson" ? node.id.slice(1) : <Icon name="flag" />}
        </span>
        <span className="node-title">{node.title}</span>
        <span className="node-stars" aria-hidden="true">
          {done ? "★★★" : "☆☆☆"}
        </span>
        <span className="node-status">
          {status === "locked" && <Icon name="lock" />}
          {statusText[status]}
        </span>
      </div>
    </li>
  );
}

function PreviewUnit({ unit, progress }) {
  const completed = unit.nodes.filter((node) => getStatus(node, progress) === "completed").length;
  return (
    <section className="skill-unit">
      <header className="unit-header">
        <p>UNIT {unit.id}</p>
        <h3>{unit.title}</h3>
        <p>
          {completed} / {unit.nodes.length} 節點
        </p>
      </header>
      <ol className="node-list">
        {unit.nodes.map((node) => (
          <PreviewNode key={node.id} node={node} status={getStatus(node, progress)} />
        ))}
      </ol>
    </section>
  );
}

// 技能樹地圖（卡片裡的縮圖）：只露出第一個單元的開頭
export function MapThumbnail() {
  return (
    <div className="skill-map-page intro-sm intro-sm-thumb" aria-hidden="true">
      <div className="map-viewport">
        <div className="skill-path">
          <PreviewUnit unit={htmlSkill.units[0]} progress={{}} />
        </div>
      </div>
    </div>
  );
}

// 闖關學習（卡片裡的縮圖）：第一個節點「認識網頁與 HTML」的任務面板上半部
export function TaskThumbnail() {
  const node = nodeById.get("H01");
  return (
    <div className="skill-map-page intro-sm intro-sm-thumb" aria-hidden="true">
      <aside className="task-panel">
        <header className="task-header">
          <h2>
            <Icon name="flag" />
            學習任務
          </h2>
          <p className="task-node-id">{node.id}</p>
        </header>
        <section className="task-content">
          <Icon name={htmlSkill.id} className="task-icon" />
          <h3>{node.title}</h3>
          <p className="task-description">{htmlSkill.intro}</p>
          <ul className="task-tags">
            <li>{htmlSkill.name}</li>
            <li>一般節點</li>
            <li>{statusText.available}</li>
          </ul>
          <dl className="task-meta">
            <div>
              <dt>前置條件</dt>
              <dd>無</dd>
            </div>
            <div>
              <dt>示範獎勵</dt>
              <dd>{xpFor(node)} XP</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  );
}

// 關卡長這樣：skill-map 頁的 HTML 學習地圖（第一個單元）
export function LevelMapPreview() {
  const stats = getStats(htmlNodes, DEMO_PROGRESS);
  return (
    <div className="skill-map-page intro-sm">
      <section className="learning-map" aria-labelledby="level-map-title">
        <header className="map-header">
          <div className="map-intro">
            <p>{htmlSkill.name.toUpperCase()} LEARNING MAP</p>
            <h2 id="level-map-title">
              <Icon name={htmlSkill.id} className="map-icon" />
              {htmlSkill.name} 學習地圖
            </h2>
            <p>{htmlSkill.goal}</p>
          </div>
          <dl className="map-stats">
            <div>
              <dt>目前等級</dt>
              <dd>Lv. {stats.level}</dd>
            </div>
            <div>
              <dt>已完成節點</dt>
              <dd>
                {stats.completed} / {stats.total}
              </dd>
            </div>
            <div>
              <dt>總獲得經驗</dt>
              <dd>{stats.xp.toLocaleString()} XP</dd>
            </div>
            <div>
              <dt>學習進度</dt>
              <dd>{stats.percent}%</dd>
            </div>
          </dl>
        </header>
        <div className="map-viewport">
          <div className="skill-path">
            <PreviewUnit unit={htmlSkill.units[0]} progress={DEMO_PROGRESS} />
          </div>
        </div>
        <footer className="map-footer">
          <label htmlFor="level-map-progress">學習進度</label>
          <progress id="level-map-progress" value={stats.completed} max={stats.total} />
          <span>
            {stats.completed} / {stats.total} 節點（{stats.percent}%）
          </span>
        </footer>
      </section>
    </div>
  );
}
