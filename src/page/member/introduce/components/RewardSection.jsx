import { REWARDS } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";
import Icon from "./Icons.jsx";
import SectionHeading from "./SectionHeading.jsx";
import firstSteps from "../../../../assets/初次啟程.png";
import explorationStart from "../../../../assets/探索起步.png";
import steadyGrowth from "../../../../assets/穩定成長.png";

// 和學習儀錶板的成就（AchievementList.jsx）用同一批圖
const ACHIEVEMENT_ICONS = {
  "first-steps": firstSteps,
  "exploration-start": explorationStart,
  "steady-growth": steadyGrowth,
};

function RewardSection() {
  const { xp, level } = REWARDS;
  return (
    <section id="rewards" className="welcome-section" aria-labelledby="reward-title">
      <div className="site-container">
        <SectionHeading
          id="reward-title"
          eyebrow={{ mobile: "LEVEL UP", desktop: "LEVEL UP YOUR LEARNING" }}
          title="獎勵機制"
        />
        <ul className="reward-grid">
          <li className="panel reward-card">
            <div className="reward-summary">
              <span className="reward-medallion tone-primary">
                <Icon name="bolt" />
              </span>
              <div>
                <p className="reward-value tone-primary">{xp.value}</p>
                <p className="reward-note">
                  <Adaptive text={xp.note} />
                </p>
              </div>
            </div>
            <div className="reward-detail only-desktop">
              <h3>{xp.title}</h3>
              <p>{xp.description}</p>
            </div>
          </li>
          <li className="panel reward-card">
            <div className="reward-summary">
              <span className="reward-medallion tone-accent">
                <Icon name="medal" />
              </span>
              <div>
                <p className="reward-value">{level.value}</p>
                <p className="reward-note">
                  <Adaptive text={level.note} />
                </p>
              </div>
              <div className="reward-percent">
                <strong>{level.percent}%</strong>
                <progress className="only-desktop" aria-label="升級進度" value={level.percent} max="100" />
              </div>
            </div>
            <div className="reward-detail only-desktop">
              <ul className="reward-achievements">
                {level.achievements.map((item) => (
                  <li key={item.name} className="reward-achievement">
                    <span className="reward-achievement-icon" aria-hidden="true">
                      <img src={ACHIEVEMENT_ICONS[item.id]} alt="" width="30" height="30" />
                    </span>
                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}

export default RewardSection;
