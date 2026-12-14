import Icon from "./Icon.jsx";
export default function SkillSelector({
  skills,
  activeSkill,
  onSelect,
  className = "",
  label = "選擇學習技能",
  controls,
}) {
  return (
    <nav className={`skill-selector${className ? ` ${className}` : ""}`} aria-label={label}>
      <ul className="skill-list">
        {skills.map((skill) => {
          return (
            <li
              className="skill-item"
              data-skill={skill.id}
              key={skill.id === null ? "all-skills" : `skill:${skill.id}`}
            >
              <button
                type="button"
                className="skill-card"
                aria-pressed={activeSkill === skill.id}
                aria-controls={controls}
                disabled={skill.disabled}
                onClick={() => onSelect(skill.id)}
              >
                <Icon name={skill.iconName ?? skill.id} className="skill-icon" />
                <span className="skill-card-text">
                  <strong>{skill.name}</strong>
                  <span>{skill.description}</span>
                  <span aria-label={skill.summaryLabel}>
                    {skill.summary ?? "進度尚未取得"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
