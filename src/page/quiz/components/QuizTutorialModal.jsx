import "./QuizTutorialModal.css";
import { Xmark } from "iconoir-react";
import { ArrowRightCircleSolid } from "iconoir-react";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../../services/api.js";
import {
  createQuizIdempotencyKey,
  startQuizAttempt,
} from "../../../services/quizzes.js";

function QuizTutorialModal({ skillId, node, onClose, onStarted, reviewOnly = false }) {
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [availabilityResult, setAvailabilityResult] = useState({ skillId: null, availability: null, error: "" });
  const idempotencyKeyRef = useRef(null);
  const isStartingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/skills/${encodeURIComponent(skillId)}/quiz-availability`, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setAvailabilityResult({ skillId, availability: result, error: "" }); })
      .catch((error) => { if (!controller.signal.aborted) setAvailabilityResult({ skillId, availability: null, error: error.message || "無法檢查題庫狀態。" }); });
    return () => controller.abort();
  }, [skillId]);

  const isCurrentSkill = availabilityResult.skillId === skillId;
  const availability = isCurrentSkill ? availabilityResult.availability : null;
  const availabilityError = isCurrentSkill ? availabilityResult.error : "";
  const tutorial = node.tutorial ?? {};
  const lessons = Array.isArray(tutorial.lessons) ? tutorial.lessons : [];
  const learningPoints = Array.isArray(tutorial.learningPoints) ? tutorial.learningPoints : [];
  const keyTerms = Array.isArray(tutorial.keyTerms) ? tutorial.keyTerms : [];
  const codeExample = tutorial.codeExample;
  const title = node.title || tutorial.title || "";
  const titleHighlight = node.categoryName && title.lastIndexOf(node.categoryName);

  const availabilityMessage = availabilityError || (availability === null
    ? "正在檢查節點解鎖狀態與可用題目…"
    : availability.reason === "SKILL_LOCKED"
      ? `請先完成前置節點：${availability.missingPrerequisiteSkillIds.join("、")}`
      : availability.reason === "INSUFFICIENT_QUESTIONS"
        ? `目前題庫有 ${availability.availableQuestionCount}/${availability.requiredQuestionCount} 題，尚未達到測驗門檻。`
        : availability.available
          ? `題庫已備妥 ${availability.availableQuestionCount} 題，測驗將抽出 ${availability.requiredQuestionCount} 題。`
          : "此節點目前無法開始測驗。");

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
          <span className="quiz-tutorial-skill">{node.categoryName} / {skillId}</span>
          {node.unit && <span className="quiz-tutorial-unit">UNIT {node.unit.id} · {node.unit.title}</span>}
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

        <h2>{titleHighlight > 0 ? <>{title.slice(0, titleHighlight)}<span>{title.slice(titleHighlight)}</span></> : title}</h2>
        <p>{node.description?.trim() || tutorial.description || "此節點將依技能地圖目標進行練習。"}</p>

        <section className="quiz-tutorial-lesson">
          <h3>教學內容</h3>
          <div className="quiz-tutorial-lesson-body">
            {lessons.map((lesson) => (
              <p key={lesson}>{lesson}</p>
            ))}
          </div>
        </section>
        <section className="quiz-tutorial-points">
          <h3>學習重點</h3>
          <ul>
            {learningPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
        {keyTerms.length > 0 && (
          <section className="quiz-tutorial-points">
            <h3>關鍵術語｜English / 繁體中文</h3>
            <ul>
              {keyTerms.map((term) => (
                <li key={`${term.english}-${term.chinese}`}>
                  <strong>{term.english}</strong>：{term.chinese}
                </li>
              ))}
            </ul>
          </section>
        )}
        {codeExample && (
          <section className="quiz-tutorial-example">
            <h3>程式碼範例</h3>
            <pre>
              <code>{codeExample}</code>
            </pre>
          </section>
        )}
        <footer className="quiz-tutorial-footer">
          {(startError || availabilityMessage) && (
            <p className="quiz-tutorial-error" role={startError || availabilityError ? "alert" : "status"}>
              {startError || availabilityMessage}
            </p>
          )}
          <button
            type="button"
            className="quiz-tutorial-start"
            onClick={reviewOnly ? handleClose : handleStartQuiz}
            disabled={!reviewOnly && (isStarting || availability?.available !== true || Boolean(availabilityError))}
          >
            {reviewOnly ? "返回測驗" : isStarting ? "建立測驗中" : availability?.available ? "開始測驗" : "測驗尚未開放"}
            <ArrowRightCircleSolid />
          </button>
        </footer>
      </div>
    </div>
  );
}

export default QuizTutorialModal;
