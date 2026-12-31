import { useEffect, useRef } from "react";
import Icon from "./Icon.jsx";
import "./SkillUnlockNotification.css";

function PixelSpark({ className, hollow = false }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 10 10" fill="currentColor" shapeRendering="crispEdges">
      <path
        fillRule="evenodd"
        d={hollow
          ? "M4 0h2v2h1v1h1v1h2v2H8v1H7v1H6v2H4V8H3V7H2V6H0V4h2V3h1V2h1z M4 3v1H3v2h1v1h2V6h1V4H6V3z"
          : "M4 0h2v3h1v1h3v2H7v1H6v3H4V7H3V6H0V4h3V3h1z"}
      />
    </svg>
  );
}

export default function SkillUnlockNotification({ nodes, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="sut-layer"
      aria-labelledby="skill-unlock-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <section className="sut-card">
        <button
          className="sut-close"
          type="button"
          aria-label="關閉技能解鎖通知"
          onClick={onClose}
        >
          <span aria-hidden="true">×</span>
        </button>
        <div className="sut-visual" aria-hidden="true">
          <div className="sut-icon-frame">
            <Icon name={nodes[0].categoryId} className="sut-icon-content" />
          </div>
          <PixelSpark className="sut-spark sut-spark-1" />
          <PixelSpark className="sut-spark sut-spark-2" hollow />
          <PixelSpark className="sut-spark sut-spark-3" />
          <PixelSpark className="sut-spark sut-spark-4" hollow />
        </div>
        <h2 className="sut-title" id="skill-unlock-title">技能解鎖成功！</h2>
        <p className="sut-subtitle">
          {nodes.length === 1
            ? "恭喜你，又向前邁進了一步。"
            : `恭喜你，已解鎖 ${nodes.length} 個新技能。`}
        </p>
        <ul className="sut-skill-list">
          {nodes.map((node) => (
            <li className="sut-skill-block" key={node.skillId}>
              <div className="sut-skill-meta">
                <span className="sut-category">{node.categoryName}</span>
                <span className="sut-unlocked">已解鎖</span>
              </div>
              <h3 className="sut-skill-name">{node.title}</h3>
              {node.description && <p className="sut-description">{node.description}</p>}
            </li>
          ))}
        </ul>
        <p className="sut-hint">
          <PixelSpark className="sut-hint-star" />
          新技能已加入你的學習路線，隨時可以開始挑戰。
        </p>
      </section>
    </dialog>
  );
}
