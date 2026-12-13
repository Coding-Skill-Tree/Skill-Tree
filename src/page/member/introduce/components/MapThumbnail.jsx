// 「技能樹地圖」卡片的示意圖：沿用 skill-map 頁學習地圖的 class 與樣式（全部限定在 .skill-map-page 底下），
// 內容是固定的示範資料，節點不能點，也不讀取任何進度。
import "../../../skill-map/style/skill-map.css";
import Icon from "../../../skill-map/components/Icon.jsx";

// x 是節點的左右偏移格數，skew 是通往下一個節點的虛線角度（算法同 skill-map 頁）
const NODES = [
  { number: "01", title: "認識 JavaScript", status: "available", x: 0, skew: 1 },
  { number: "02", title: "變數與常數", status: "locked", x: 1, skew: -1 },
  { number: "03", title: "資料型別", status: "locked", x: 0, skew: 0 },
];

function MapThumbnail({ label }) {
  return (
    <div className="skill-map-page map-thumbnail" role="img" aria-label={label}>
      <div className="map-viewport">
        <div className="skill-path catalog-route">
          <section className="catalog-route-group">
            <header className="unit-header">
              <p>CATEGORY 03</p>
              <h3>JavaScript</h3>
              <p>36 個節點</p>
            </header>
            <ol className="node-list catalog-route-nodes">
              {NODES.map((node) => (
                <li
                  key={node.number}
                  className={`skill-node catalog-route-node is-${node.status} has-map-edge`}
                  style={{
                    "--catalog-x": `${node.x * 42}px`,
                    "--catalog-mobile-x": `${node.x * 25}px`,
                    "--catalog-skew": `${node.skew * 20.4}deg`,
                    "--catalog-mobile-skew": `${node.skew * 14}deg`,
                  }}
                >
                  <div className="node-button" aria-pressed={node.status === "available"}>
                    <span className="node-icon">{node.number}</span>
                    <span className="node-title">{node.title}</span>
                    <span className="node-stars">JavaScript</span>
                    <span className="node-status">
                      {node.status === "locked" && <Icon name="lock" />}
                      {node.status === "locked" ? "尚未解鎖" : "可查看"}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}

export default MapThumbnail;
