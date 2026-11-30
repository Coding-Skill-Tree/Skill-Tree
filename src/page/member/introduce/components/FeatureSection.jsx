import { FEATURES } from "../data/welcomeContent.js";
import IllustrationCard from "./IllustrationCard.jsx";
import { MapThumbnail, TaskThumbnail } from "./SkillMapPreview.jsx";

// 這兩張卡的示意圖直接用 skill-map 頁的畫面（技能樹地圖、闖關學習的任務面板）
const PREVIEWS = {
  "skill-map": <MapThumbnail />,
  "quest-learning": <TaskThumbnail />,
};

function FeatureSection() {
  return (
    <section className="welcome-section" aria-labelledby="feature-title">
      <h2 id="feature-title" className="section-title">
        這是什麼網站？
      </h2>
      <ul className="card-grid card-grid-3">
        {FEATURES.map((feature) => (
          <li key={feature.id}>
            <IllustrationCard
              image={feature.image}
              imageAlt={feature.imageAlt}
              preview={PREVIEWS[feature.id]}
              title={feature.title}
              description={feature.description}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default FeatureSection;
