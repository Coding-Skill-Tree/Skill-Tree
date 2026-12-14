import { skills } from "../data/skills.js";
import { getNodes } from "../lib/progress.js";
import Icon from "./Icon.jsx";
import "./SkillUnlockNotification.css";

const skillByNodeId = new Map(
  skills.flatMap((skill) => getNodes(skill).map((node) => [node.id, skill])),
);

export default function SkillUnlockNotification({ nodes, onClose }) {
  const firstSkill = skillByNodeId.get(nodes[0].id);

  return (
    <div className="sut-layer">
      <section className="sut-card" role="status" aria-live="polite" aria-atomic="true">
        <span className="sut-topline" aria-hidden="true" />
        <button
          className="sut-close"
          type="button"
          aria-label="關閉技能解鎖通知"
          onClick={onClose}
        >
          <span aria-hidden="true">×</span>
        </button>
        <div className="sut-header">
          <span className="sut-status-dot" aria-hidden="true">✓</span>
          <span className="sut-eyebrow">NEW SKILL UNLOCKED</span>
        </div>
        <div className="sut-visual" aria-hidden="true">
          <div className="sut-halo" />
          <div className="sut-icon-frame">
            <Icon name={firstSkill?.id ?? "brand"} className="sut-icon-content" />
          </div>
          <span className="sut-spark sut-spark-1">✦</span>
          <span className="sut-spark sut-spark-2">✧</span>
          <span className="sut-spark sut-spark-3">✦</span>
          <span className="sut-spark sut-spark-4">✧</span>
        </div>
        <h2 className="sut-title">技能解鎖成功！</h2>
        <p className="sut-subtitle">
          {nodes.length === 1
            ? "恭喜你，又向前邁進了一步。"
            : `恭喜你，已解鎖 ${nodes.length} 個新技能。`}
        </p>
        <ul className="sut-skill-list">
          {nodes.map((node) => {
            const skill = skillByNodeId.get(node.id);
            return (
              <li className="sut-skill-block" key={node.id}>
                <div className="sut-skill-meta">
                  <span className="sut-category">{skill?.name ?? "技能"}</span>
                  <span className="sut-unlocked">✓ 已解鎖</span>
                </div>
                <h3 className="sut-skill-name">{node.title}</h3>
                {node.topic && <p className="sut-description">{node.topic}</p>}
              </li>
            );
          })}
        </ul>
        <p className="sut-hint">✦ 新技能已加入你的學習路線，隨時可以開始挑戰。</p>
      </section>
    </div>
  );
}
