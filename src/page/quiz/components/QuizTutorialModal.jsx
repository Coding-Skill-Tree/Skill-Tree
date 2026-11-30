import "./QuizTutorialModal.css";
import { Xmark } from "iconoir-react";
import { ArrowRightCircleSolid } from "iconoir-react";
import { tutorialsBySkillId } from "../data/tutorials";
import { useState, useRef } from "react";
import {
  createQuizIdempotencyKey,
  startQuizAttempt,
} from "../../../services/quizzes.js";

function QuizTutorialModal({ skillId, onClose, onStarted }) {
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const idempotencyKeyRef = useRef(null);
  const isStartingRef = useRef(false);

  const tutorial = tutorialsBySkillId[skillId];
  if (!Object.hasOwn(tutorialsBySkillId, skillId)) {
    return (
      <div className="quiz-tutorial-modal">
        <div className="quiz-tutorial-content">
          <p>教材尚未準備完成</p>
          <button type="button" onClick={onClose}>
            關閉
          </button>
        </div>
      </div>
    );
  }
  async function handleStartQuiz() {
    if (isStartingRef.current) {
      return;
    }
    isStartingRef.current = true;
    setIsStarting(true);
    setStartError("");

    try {
      if (idempotencyKeyRef.current === null) {
        idempotencyKeyRef.current = createQuizIdempotencyKey();
      }

      const result = await startQuizAttempt(skillId, idempotencyKeyRef.current);

      if (typeof result?.attemptId !== "string" || !result.attemptId) {
        throw new Error("未取得有效的測驗 ID。");
      }
      if (result.status !== "in_progress") {
        throw new Error("此測驗已結束，請重新開啟教學視窗建立測驗");
      }

      onStarted(result.attemptId);
    } catch (error) {
      setStartError(error.message || "建立測驗失敗，請稍後再試");
    } finally {
      isStartingRef.current = false;
      setIsStarting(false);
    }
  }
  function handleClose() {
    if (isStartingRef.current) {
      return;
    }
    onClose();
  }

  return (
    <div className="quiz-tutorial-modal">
      <div className="quiz-tutorial-content">
        <header className="quiz-tutorial-header">
          <span>{tutorial.label}</span>
          <button
            type="button"
            aria-label="關閉教學視窗"
            className="quiz-tutorial-close"
            onClick={handleClose}
            disabled={isStarting}
          >
            <Xmark />
          </button>
        </header>

        <h2>{tutorial.title}</h2>
        <p>{tutorial.description}</p>

        <section className="quiz-tutorial-lesson">
          <h3>教學內容</h3>
          {tutorial.lessons.map((lesson) => (
            <p key={lesson}>{lesson}</p>
          ))}
        </section>
        <section className="quiz-tutorial-points">
          <h3>學習重點</h3>
          <ul>
            {tutorial.learningPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
        <section className="quiz-tutorial-example">
          <h3>程式碼範例</h3>
          <pre>
            <code>{tutorial.codeExample}</code>
          </pre>
        </section>
        <footer className="quiz-tutorial-footer">
          {startError && (
            <p className="quiz-tutorial-error" role="alert">
              {startError}
            </p>
          )}
          <button
            type="button"
            className="quiz-tutorial-start"
            onClick={handleStartQuiz}
            disabled={isStarting}
          >
            {isStarting ? "建立測驗中" : "開始測驗"}
            <ArrowRightCircleSolid />
          </button>
        </footer>
      </div>
    </div>
  );
}

export default QuizTutorialModal;
