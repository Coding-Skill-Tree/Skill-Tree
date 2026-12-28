import { SKILLS } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";
import Icon from "../../../skill-map/components/Icon.jsx";

function SkillCards() {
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
              <div className="skill-tile">
                <Icon name={skill.icon} className="skill-tile-icon" />
                <strong>{skill.name}</strong>
                <span className="skill-tile-description">
                  <Adaptive text={skill.description} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default SkillCards;
