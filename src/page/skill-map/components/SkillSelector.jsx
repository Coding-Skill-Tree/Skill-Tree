import Icon from "./Icon.jsx";
import { getNodes, getStats } from "../lib/progress.js";
export default function SkillSelector({
  skills,
  activeSkill,
  progress,
  onSelect,
  className = "",
  label = "選擇學習技能",
  controls,
}) {
  return (
    <nav className={`skill-selector${className ? ` ${className}` : ""}`} aria-label={label}>
      <ul className="skill-list">
        {skills.map((skill) => {
          const stats = skill.summary == null
            ? getStats(getNodes(skill), progress)
            : null;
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
                    {skill.summary ?? `${stats.completed} / ${stats.total} 節點 · ${stats.percent}%`}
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
