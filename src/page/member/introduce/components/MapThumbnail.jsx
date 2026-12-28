// 「技能樹地圖」卡片的示意圖：三個節點連成的地圖路線，內容是固定的示範資料。
const NODES = [
  { number: "01", status: "done" },
  { number: "02", status: "current" },
  { number: "03", status: "locked" },
];

function MapThumbnail({ label }) {
  return (
    <div className="feature-thumbnail" role="img" aria-label={label}>
      <div className="feature-thumbnail-card">
        <p className="feature-thumbnail-row">
          <span className="feature-thumbnail-label tone-primary">CATEGORY 01・JAVASCRIPT</span>
          <span className="feature-thumbnail-label tone-info">地圖路線</span>
        </p>
        <div className="map-route">
          {NODES.map((node, index) => (
            <span key={node.number} className="map-route-step">
              {/* 節點之間的連線：走過的是實線，還沒走到的是虛線 */}
              {index > 0 && <span className={`map-route-line is-${NODES[index - 1].status}`} />}
              <span className={`map-route-node is-${node.status}`}>{node.number}</span>
            </span>
          ))}
        </div>
        <p className="feature-thumbnail-text">認識 JavaScript → 變數與運算 → 條件流程</p>
      </div>
    </div>
  );
}

export default MapThumbnail;
