import { useState, useEffect, useRef } from "react";
import "./QuizPage.css";
import { OpenBook } from "iconoir-react";
import { ArrowLeftTagSolid } from "iconoir-react";
import { ArrowRightTagSolid } from "iconoir-react";
import { useParams, useNavigate, Navigate } from "react-router";
import {
  getQuizAttempt,
  submitQuizAnswer,
  completeQuizAttempt,
} from "../../services/quizzes.js";

function isValidAnswer(answer) {
  if (answer === null) {
    return true;
  }
  if (typeof answer !== "object" || Array.isArray(answer)) {
    return false;
  }
  if (
    !Array.isArray(answer.selectedChoices) ||
    answer.selectedChoices.length !== 1
  ) {
    return false;
  }
  const selectedChoice = answer.selectedChoices[0];
  return (
    Number.isInteger(selectedChoice) &&
    selectedChoice >= 0 &&
    selectedChoice <= 2
  );
}

function isValidQuestion(question, index) {
  if (!question) {
    return false;
  }
  return (
    question.ordinal === index + 1 &&
    typeof question.prompt === "string" &&
    question.prompt.trim() !== "" &&
    question.answerMode === "single" &&
    Array.isArray(question.choices) &&
    question.choices.length === 3 &&
    question.choices.every(
      (choice) => typeof choice === "string" && choice.trim() !== "",
    ) &&
    isValidAnswer(question.answer)
  );
}

function isValidCompletion(result, attempt) {
  return (
    result?.attemptId === attempt.attemptId &&
    result.skillId === attempt.skillId &&
    result.status === "completed" &&
    result.totalCount === attempt.totalCount &&
    Number.isInteger(result.correctCount) &&
    result.correctCount >= 0 &&
    result.correctCount <= result.totalCount &&
    result.passingScore === 80 &&
    typeof result.passed === "boolean" &&
    result.passed ===
      result.correctCount * 100 >= result.totalCount * result.passingScore &&
    typeof result.completedAt === "string" &&
    Number.isFinite(Date.parse(result.completedAt))
  );
}

function QuizPage() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [draftAnswers, setDraftAnswers] = useState({});
  const savingRef = useRef(false);
  const [requestAttemptId, setRequestAttemptId] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const requestVersionRef = useRef(0);
  const [needsReload, setNeedsReload] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    let ignore = false;

    async function loadAttempt() {
      setRequestAttemptId(attemptId);
      setIsLoading(true);
      setLoadError("");
      setAttempt(null);
      setCurrentQuestionIndex(0);
      setDraftAnswers({});
      setSubmitError("");
      setIsSubmitting(false);
      setNeedsReload(false);
      try {
        if (!attemptId) {
          throw new Error("缺少測驗 ID");
        }
        const result = await getQuizAttempt(attemptId);

        if (ignore) {
          return;
        }

        if (
          result?.attemptId !== attemptId ||
          !Array.isArray(result.questions) ||
          result.questions.length !== 5 ||
          result.totalCount !== result.questions.length ||
          !result.questions.every(isValidQuestion)
        ) {
          throw new Error("測驗資料格式不正確");
        }
        const actualAnsweredCount = result.questions.filter(
          (question) => question.answer !== null,
        ).length;
        if (
          (result.status !== "in_progress" && result.status !== "completed") ||
          !Number.isInteger(result.answeredCount) ||
          result.answeredCount < 0 ||
          result.answeredCount > result.totalCount ||
          result.answeredCount !== actualAnsweredCount ||
          (result.status === "completed" &&
            result.answeredCount !== result.totalCount)
        ) {
          throw new Error("測驗作答資料不一致");
        }

        const firstUnansweredIndex = result.questions.findIndex(
          (question) => question.answer === null,
        );
        const resumeIndex =
          firstUnansweredIndex === -1
            ? result.totalCount - 1
            : firstUnansweredIndex;
        setAttempt(result);
        let restoredIndex = resumeIndex;
        const restoredDrafts = {};
        try {
          const saved = JSON.parse(sessionStorage.getItem(`quiz-draft:${attemptId}`));
          if (result.status === "in_progress" && saved) {
            if (Number.isInteger(saved.index) && saved.index >= 0 && saved.index < result.totalCount) {
              restoredIndex = saved.index;
            }
            for (const item of result.questions) {
              const draft = saved.answers?.[item.ordinal];
              const serverChoice = item.answer?.selectedChoices[0] ?? null;
              // Restore only edits based on the current server answer, never stale saved answers.
              if (draft && isValidAnswer(draft.answer) && draft.answer !== null &&
                  draft.base === serverChoice && draft.answer.selectedChoices[0] !== serverChoice) {
                restoredDrafts[item.ordinal] = draft;
              }
            }
          }
          if (result.status === "completed") sessionStorage.removeItem(`quiz-draft:${attemptId}`);
          else sessionStorage.setItem(`quiz-draft:${attemptId}`, JSON.stringify({ index: restoredIndex, answers: restoredDrafts }));
        } catch {
          setSubmitError("瀏覽器無法恢復草稿，已載入伺服器保存的答案。");
        }
        setDraftAnswers(restoredDrafts);
        setCurrentQuestionIndex(restoredIndex);
      } catch (error) {
        if (!ignore) {
          setLoadError(error?.message || "取得測驗失敗，請稍後再試。");
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }
    loadAttempt();
    return () => {
      ignore = true;
      requestVersionRef.current += 1;
    };
  }, [attemptId, retryCount]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError("");
    setRetryCount((prev) => prev + 1);
  }

  if (
    isLoading ||
    requestAttemptId !== attemptId ||
    (attempt && attempt.attemptId !== attemptId)
  ) {
    return (
      <section className="quiz-page">
        <div className="quiz-container">
          <p>正在載入測驗...</p>
        </div>
      </section>
    );
  }
  if (loadError || !attempt) {
    return (
      <section className="quiz-page">
        <div className="quiz-container">
          <p role="alert">{loadError || "找不到測驗資料。"}</p>
          <button
            type="button"
            className="quiz-submit-button"
            onClick={handleRetry}
          >
            重新載入
          </button>
        </div>
      </section>
    );
  }
  if (attempt.status === "completed") {
    return <Navigate to={`/quiz/attempts/${attemptId}/result`} replace />;
  }
  const question = attempt.questions[currentQuestionIndex];
  if (!question) {
    return (
      <section className="quiz-page">
        <div className="quiz-container">
          <p role="alert">找不到目前的測驗題目。</p>
        </div>
      </section>
    );
  }
  const optionLabels = ["A", "B", "C"];
  const displayedAnswer = (draftAnswers[question.ordinal]?.answer ?? question.answer)?.selectedChoices[0] ?? null;
  const answeredCount = attempt.questions.filter((item) => (draftAnswers[item.ordinal]?.answer ?? item.answer) !== null).length;
  const progress = (question.ordinal / attempt.totalCount) * 100;
  const isLastQuestion = currentQuestionIndex === attempt.totalCount - 1;

  function persistDrafts(answers, index) {
    try {
      sessionStorage.setItem(`quiz-draft:${attemptId}`, JSON.stringify({ index, answers }));
    } catch {
      setSubmitError("瀏覽器無法保存草稿，重新整理前請先切題儲存答案。");
    }
  }

  function handleSelectAnswer(index) {
    const drafts = { ...draftAnswers };
    const base = question.answer?.selectedChoices[0] ?? null;
    if (index === base) delete drafts[question.ordinal];
    else drafts[question.ordinal] = { base, answer: { selectedChoices: [index] } };
    setDraftAnswers(drafts);
    setSubmitError("");
    persistDrafts(drafts, currentQuestionIndex);
  }

  // Save outstanding edits before navigation; only /complete locks the attempt.
  async function handleSubmitAnswer(targetIndex) {
    if (savingRef.current || isSubmitting || needsReload) return;
    const requestVersion = requestVersionRef.current;
    let answerPending = true;
    savingRef.current = true;
    setIsSubmitting(true);
    setSubmitError("");
    let updatedAttempt = attempt;
    const remainingDrafts = { ...draftAnswers };
    try {
      for (const [ordinal, draft] of Object.entries(draftAnswers)) {
        const result = await submitQuizAnswer(attemptId, Number(ordinal), draft.answer.selectedChoices);
        if (requestVersion !== requestVersionRef.current) return;
        if (result?.ordinal !== Number(ordinal) || !result.answer ||
            !isValidAnswer(result.answer) ||
            result.answer.selectedChoices[0] !== draft.answer.selectedChoices[0]) {
          throw new Error("作答回應資料格式不正確");
        }
        const questions = updatedAttempt.questions.map((item) =>
          item.ordinal === result.ordinal ? { ...item, answer: result.answer } : item);
        updatedAttempt = { ...updatedAttempt, questions,
          answeredCount: questions.filter((item) => item.answer !== null).length };
        setAttempt(updatedAttempt);
        delete remainingDrafts[ordinal];
        setDraftAnswers({ ...remainingDrafts });
        persistDrafts(remainingDrafts, currentQuestionIndex);
      }
      answerPending = false;
      if (targetIndex !== null) {
        setCurrentQuestionIndex(targetIndex);
        persistDrafts(remainingDrafts, targetIndex);
        return;
      }
      if (updatedAttempt.questions.some((item) => item.answer === null)) {
        throw new Error("尚未完成全部題目作答，請返回未作答題目。");
      }
      const result = await completeQuizAttempt(attemptId);
      if (requestVersion !== requestVersionRef.current) return;
      if (!isValidCompletion(result, updatedAttempt)) throw new Error("正式結算資料格式不正確");
      try { sessionStorage.removeItem(`quiz-draft:${attemptId}`); } catch { /* Server completion remains authoritative. */ }
      navigate(`/quiz/attempts/${attemptId}/result`, {
        replace: true,
        state: result.passed && result.newlyUnlockedSkills?.length
          ? { newlyUnlockedSkills: result.newlyUnlockedSkills }
          : null,
      });
    } catch (error) {
      if (requestVersion !== requestVersionRef.current) return;
      if (answerPending) {
        setNeedsReload(true);
        setSubmitError("無法確認答案是否已保存，請重新載入測驗。");
      } else {
        setSubmitError(error?.message || "測驗結算失敗，請重新提交測驗。");
      }
    } finally {
      savingRef.current = false;
      if (requestVersion === requestVersionRef.current) setIsSubmitting(false);
    }
  }

  function handlePrevQuestion() {
    if (currentQuestionIndex > 0) handleSubmitAnswer(currentQuestionIndex - 1);
  }

  function handleNextQuestion() {
    if (displayedAnswer !== null) handleSubmitAnswer(isLastQuestion ? null : currentQuestionIndex + 1);
  }
  return (
    <>
      <section className="quiz-page">
        <div className="quiz-container">
          <div className="quiz-header">
            <span className="quiz-skill">QUEST QUIZ · {attempt.skillId}</span>
            <span>第 {question.ordinal} / {attempt.totalCount} 題</span>
            <span className="quiz-answered-count">已作答 {answeredCount} 題</span>
            <button
              className="quiz-review-button"
              type="button"
              onClick={() => navigate(`/learn/${encodeURIComponent(attempt.skillId)}`, { state: { returnToAttemptId: attemptId } })}
              disabled={isSubmitting}
            >
              <OpenBook />回顧教學
            </button>
          </div>
          <div className="quiz-progress">
            <div
              className="quiz-progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p className="quiz-question-category">{attempt.skillId} · 技能測驗</p>
          <h2 className="quiz-question-title">{question.prompt}</h2>
          {question.codeSnippet?.trim() && (
            <pre className="quiz-code-snippet" aria-label="題目程式碼範例">
              <code>{question.codeSnippet}</code>
            </pre>
          )}
          <div className="quiz-options">
            {question.choices.map((choice, index) => (
              <button
                key={index}
                className={`quiz-option ${displayedAnswer === index ? "selected" : ""}`}
                onClick={() => handleSelectAnswer(index)}
                disabled={isSubmitting || needsReload}
                aria-pressed={displayedAnswer === index}
              >
                <span>{optionLabels[index]}</span>
                <span>{choice}</span>
              </button>
            ))}
          </div>
          {submitError && (
            <p className="wrong-text" role="alert">
              {submitError}
            </p>
          )}
          {needsReload && (
            <button
              type="button"
              className="quiz-submit-button"
              onClick={handleRetry}
            >
              重新載入測驗
            </button>
          )}
          <div className="quiz-navigation">
            <p className="quiz-navigation-hint">選擇答案後，點擊下一題。</p>
            <button
              className="quiz-last-button"
              onClick={handlePrevQuestion}
              disabled={
                isSubmitting || needsReload || currentQuestionIndex === 0
              }
            >
              <ArrowLeftTagSolid />
              上一題
            </button>
            <button
              className="quiz-next-button"
              onClick={handleNextQuestion}
              disabled={
                isSubmitting ||
                needsReload ||
                displayedAnswer === null
              }
            >
              {isSubmitting ? (isLastQuestion ? "結算中..." : "儲存中...") : (isLastQuestion ? "提交測驗" : "下一題")}
              <ArrowRightTagSolid />
            </button>

          </div>
        </div>
      </section>
    </>
  );
}

export default QuizPage;
