import { useState } from "react";
import { SKILLS } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";
import Icon from "../../../skill-map/components/Icon.jsx";

// 可以學的技能：點選的卡片以亮綠底標示（和 skill-map 頁一致），預設 HTML；只切換外觀，不影響其他區塊。
function SkillCards() {
  const [selectedId, setSelectedId] = useState("html");

  return (
    <section id="skills" className="welcome-section skill-section" aria-labelledby="skills-title">
      <div className="site-container">
        <header className="section-heading">
          <p className="section-eyebrow tone-primary only-desktop">CHOOSE YOUR SKILL</p>
          <h2 id="skills-title" className="section-title">
            可以學的技能
          </h2>
        </header>
        <ul className="skill-grid">
          {SKILLS.map((skill) => (
            <li key={skill.id}>
              <button
                type="button"
                className="skill-tile"
                aria-pressed={skill.id === selectedId}
                onClick={() => setSelectedId(skill.id)}
              >
                <Icon name={skill.icon} className="skill-tile-icon" />
                <strong>{skill.name}</strong>
                <span className="skill-tile-description">
                  <Adaptive text={skill.description} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default SkillCards;
