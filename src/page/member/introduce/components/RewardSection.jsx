import { REWARDS } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";
import Icon from "./Icons.jsx";
import SectionHeading from "./SectionHeading.jsx";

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
                <p className="reward-chip only-desktop">{xp.total}</p>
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
              <h3>{level.title}</h3>
              <ul className="reward-achievements">
                {level.achievements.map((item) => (
                  <li key={item.name} className="reward-achievement">
                    <span className="reward-achievement-icon" aria-hidden="true">
                      {item.icon}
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
