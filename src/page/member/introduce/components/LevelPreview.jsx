import { LEVEL_PREVIEW as map } from "../data/welcomeContent.js";
import Icon from "./Icons.jsx";
import SectionHeading from "./SectionHeading.jsx";

function LevelNode({ node }) {
  const { status } = node;
  let mark = node.number;
  if (status === "done") mark = <Icon name="check" />;
  else if (node.isBoss) mark = <Icon name="flag" />;

  return (
    <li className={`level-node is-${status}${node.desktopOnly ? " only-desktop" : ""}`}>
      <span className="level-node-mark" aria-hidden="true">
        {mark}
      </span>
      <span className="level-node-text">
        <strong>{node.title}</strong>
        {status === "done" ? (
          <span className="level-node-stars only-desktop" role="img" aria-label="三顆星">
            ★ ★ ★
          </span>
        ) : (
          <span className="only-desktop">{node.note}</span>
        )}
      </span>
      <span className="level-node-badge">
        {status === "locked" && <Icon name="lock" className="only-desktop" />}
        {map.statusText[status]}
      </span>
    </li>
  );
}

// 關卡長這樣：HTML 學習地圖的靜態示意（節點不能點）
function LevelPreview() {
  return (
    <section id="levels" className="welcome-section" aria-labelledby="level-title">
      <div className="site-container">
        <SectionHeading id="level-title" eyebrow="LEARNING MAP" tone="info" title="關卡長這樣" />
        <div className="panel level-map">
          <header className="level-map-header">
            <div>
              <p className="level-map-eyebrow">{map.eyebrow}</p>
              <h3>{map.title}</h3>
              <p className="level-map-goal">{map.goal}</p>
            </div>
            <dl className="level-map-stats">
              {map.stats.map((stat) => (
                <div key={stat.label} className={stat.desktopOnly ? "only-desktop" : undefined}>
                  <dt>{stat.label}</dt>
                  <dd className={stat.tone && `tone-${stat.tone}`}>{stat.value}</dd>
                </div>
              ))}
            </dl>
          </header>
          <div className="level-map-body">
            <div className="level-unit">
              <p>
                <span className="level-unit-id">{map.unitId}</span>
                <span className="only-mobile"> ・ </span>
                <strong>{map.unitName}</strong>
              </p>
              <span className="level-unit-count">
                {map.completed} / {map.unitTotal}
                <span className="only-desktop"> 節點</span>
              </span>
            </div>
            <ol className="level-node-list">
              {map.nodes.map((node) => (
                <LevelNode key={node.number} node={node} />
              ))}
            </ol>
          </div>
          <footer className="level-map-footer">
            <span className="only-desktop" aria-hidden="true">
              學習進度
            </span>
            <progress aria-label="學習進度" value={map.completed} max={map.total} />
            <span className="only-desktop">
              {map.completed} / {map.total} 節點（{map.percent}%）
            </span>
            <span className="only-mobile">{map.percent}%</span>
          </footer>
        </div>
      </div>
    </section>
  );
}

export default LevelPreview;
