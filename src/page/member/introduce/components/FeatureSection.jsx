import { FEATURES } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";
import Icon from "./Icons.jsx";
import MapThumbnail from "./MapThumbnail.jsx";
import SectionHeading from "./SectionHeading.jsx";
import TaskThumbnail from "./TaskThumbnail.jsx";
import GrowthThumbnail from "./GrowthThumbnail.jsx";

const THUMBNAILS = { skillMap: MapThumbnail, task: TaskThumbnail, growth: GrowthThumbnail };

function FeatureSection() {
  return (
    <section id="features" className="welcome-section" aria-labelledby="feature-title">
      <div className="site-container">
        <SectionHeading id="feature-title" eyebrow="HOW IT WORKS" tone="accent" title="這是什麼網站？" />
        <ul className="feature-grid">
          {FEATURES.map((feature) => {
            const Thumbnail = THUMBNAILS[feature.art];
            return (
              <li key={feature.id} className="panel feature-card">
                {Thumbnail ? (
                  <Thumbnail label={feature.artLabel} />
                ) : (
                  <img className="feature-art" src={feature.image} alt={feature.artLabel} />
                )}
                <div className="feature-body">
                  <h3>
                    <Icon name={feature.icon} className={`only-desktop tone-${feature.tone}`} />
                    {feature.title}
                  </h3>
                  <p>
                    <Adaptive text={feature.description} />
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default FeatureSection;
