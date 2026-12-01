import { useState, useEffect, useRef } from "react";
import "./QuizPage.css";
import { Xmark } from "iconoir-react";
import { ArrowLeftTagSolid } from "iconoir-react";
import { ArrowRightTagSolid } from "iconoir-react";
import { useParams } from "react-router";
import { getQuizAttempt, submitQuizAnswer } from "../../services/quizzes.js";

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const requestVersionRef = useRef(0);

  useEffect(() => {
    let ignore = false;

    async function loadAttempt() {
      setRequestAttemptId(attemptId);
      setIsLoading(true);
      setLoadError("");
      setAttempt(null);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setSubmitError("");
      setIsSubmitting(false);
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

        const firstUnansweredIndex = result.questions.findIndex(
          (question) => question.answer === null,
        );
        const resumeIndex =
          firstUnansweredIndex === -1
            ? result.totalCount - 1
            : firstUnansweredIndex;
        setAttempt(result);
        setCurrentQuestionIndex(resumeIndex);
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

  //===============================================================================
  // 提交答案功能

  async function handleSubmitAnswer() {
    if (isSubmitting || isSubmitted || selectedAnswer === null) {
      return;
    }
    const requestVersion = requestVersionRef.current;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const result = await submitQuizAnswer(attemptId, question.ordinal, [
        selectedAnswer,
      ]);
      if (requestVersion !== requestVersionRef.current) {
        return;
      }

      if (
        result?.ordinal !== question.ordinal ||
        result.answer === null ||
        !isValidAnswer(result.answer) ||
        result.answer.selectedChoices[0] !== selectedAnswer
      ) {
        throw new Error("作答回應資料格式不正確");
      }
      setAttempt((prev) => {
        if (!prev || prev.attemptId !== attemptId) {
          return prev;
        }

        const updatedQuestions = prev.questions.map((item) => {
          if (item.ordinal === result.ordinal) {
            return { ...item, answer: result.answer };
          }
          return item;
        });
        return {
          ...prev,
          questions: updatedQuestions,
          answeredCount: updatedQuestions.filter((item) => item.answer !== null)
            .length,
        };
      });
    } catch (error) {
      if (requestVersion !== requestVersionRef.current) {
        return;
      }

      setSubmitError(error?.message || "提交答案錯誤，請稍後再試");
    } finally {
      if (requestVersion === requestVersionRef.current) {
        setIsSubmitting(false);
      }
    }
  }

  //===============================================================================
  // 上一題切換函式
  function handlePrevQuestion() {
    if (isSubmitting || currentQuestionIndex === 0) {
      return;
    }
    setCurrentQuestionIndex((prev) => prev - 1);
    setSelectedAnswer(null);
    setSubmitError("");
  }

  //===============================================================================
  // 下一題切換函式
  function handleNextQuestion() {
    if (
      isSubmitting ||
      currentQuestionIndex === attempt.totalCount - 1 ||
      !isSubmitted
    ) {
      return;
    }
    setCurrentQuestionIndex((prev) => prev + 1);
    setSelectedAnswer(null);
    setSubmitError("");
  }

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
                disabled={isSubmitting || isSubmitted}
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
          {submitError && (
            <p className="wrong-text" role="alert">
              {submitError}
            </p>
          )}
          <div className="quiz-navigation">
            <button
              className="quiz-last-button"
              onClick={handlePrevQuestion}
              disabled={isSubmitting || currentQuestionIndex === 0}
            >
              <ArrowLeftTagSolid />
              上一題
            </button>
            <button
              className="quiz-next-button"
              onClick={handleNextQuestion}
              disabled={
                isSubmitting ||
                currentQuestionIndex === attempt.totalCount - 1 ||
                !isSubmitted
              }
            >
              下一題
              <ArrowRightTagSolid />
            </button>
            <button
              className="quiz-submit-button"
              onClick={handleSubmitAnswer}
              disabled={isSubmitting || isSubmitted || selectedAnswer === null}
            >
              {isSubmitting ? "提交中" : "提交答案"}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export default QuizPage;
