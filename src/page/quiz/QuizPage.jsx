import { useState, useEffect } from "react";
import "./QuizPage.css";
import { Xmark } from "iconoir-react";
import { ArrowLeftTagSolid } from "iconoir-react";
import { ArrowRightTagSolid } from "iconoir-react";
import { useParams } from "react-router";
import { getQuizAttempt } from "../../services/quizzes.js";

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
    selectedChoice <= 2 &&
    typeof answer.isCorrect === "boolean"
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

function QuizPage() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [requestAttemptId, setRequestAttemptId] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let ignore = false;

    async function loadAttempt() {
      setRequestAttemptId(attemptId);
      setIsLoading(true);
      setLoadError("");
      setAttempt(null);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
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
          !result.questions.every(
            (question, index) =>
              (question.answer !== null) === index < result.answeredCount,
          ) ||
          (result.status === "completed" &&
            result.answeredCount !== result.totalCount)
        ) {
          throw new Error("測驗作答資料不一致");
        }

        setAttempt(result);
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
  if (attempt.status !== "in_progress") {
    return (
      <section className="quiz-page">
        <div className="quiz-container">
          <p>此測驗已無法繼續作答</p>
        </div>
      </section>
    );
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
  const isSubmitted = Boolean(question.answer);
  const isCorrect = question.answer?.isCorrect;
  const displayedAnswer = isSubmitted
    ? question.answer?.selectedChoices?.[0]
    : selectedAnswer;
  const progress = (question.ordinal / attempt.totalCount) * 100;
  return (
    <>
      <section className="quiz-page">
        <div className="quiz-container">
          <div className="quiz-header">
            <p>
              HTML / QUESTION {question.ordinal} OF {attempt.totalCount}
            </p>
            <button className="quiz-close-button" aria-label="關閉測驗">
              <Xmark />
            </button>
          </div>
          <div className="quiz-progress">
            <div
              className="quiz-progress-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <h2 className="quiz-question-title">{question.prompt}</h2>
          <div className="quiz-options">
            {question.choices.map((choice, index) => (
              <button
                key={index}
                className={`quiz-option ${displayedAnswer === index ? "selected" : ""} ${isSubmitted && displayedAnswer === index && isCorrect === false ? "wrong" : ""}`}
                onClick={() => setSelectedAnswer(index)}
                disabled={isSubmitted}
                aria-pressed={displayedAnswer === index}
              >
                <span>{optionLabels[index]}</span>
                <span>{choice}</span>
              </button>
            ))}
          </div>
          {isSubmitted && (
            <p className={isCorrect ? "correct-text" : "wrong-text"}>
              {isCorrect ? "回答正確" : "回答錯誤"}
            </p>
          )}
          <div className="quiz-navigation">
            <button className="quiz-last-button" disabled>
              <ArrowLeftTagSolid />
              上一題
            </button>
            <button className="quiz-next-button" disabled>
              下一題
              <ArrowRightTagSolid />
            </button>
            <button className="quiz-submit-button" disabled>
              提交測驗
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export default QuizPage;
