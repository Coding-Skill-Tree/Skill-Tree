import { LevelMapPreview } from "./SkillMapPreview.jsx";

// 關卡長這樣：用 skill-map 頁的 HTML 學習地圖當示意（純展示，節點不能點）。
function LevelPreview() {
  return (
    <section className="welcome-section level-section" aria-labelledby="level-title">
      <p className="section-eyebrow">LEARNING MAP</p>
      <h2 id="level-title" className="section-title">
        關卡長這樣
      </h2>
      <LevelMapPreview />
    </section>
  );
}

export default LevelPreview;
