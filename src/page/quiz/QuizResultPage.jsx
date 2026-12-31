import QuizAnswerList from "./components/QuizAnswerList.jsx";
import "./QuizResultPage.css";
import { Refresh, ArrowRight, Trophy, OpenBook, Map } from "iconoir-react";
import { useState, useEffect } from "react";
import { getQuizResult } from "../../services/quizzes.js";
import { notifyMemberStateUpdated } from "../../services/memberStateEvents.js";
import { useParams, useNavigate, useLocation } from "react-router";

const XP_STATUS_INITIAL_POLL_DELAY_MS = 1500;
const XP_STATUS_POLL_INTERVAL_MS = 5000;
const XP_STATUS_POLL_WINDOW_MS = 90_000;

function isValidQuizResult(data, attemptId) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return false;
  }
  if (
    typeof data.attemptId !== "string" ||
    data.attemptId.trim() === "" ||
    data.attemptId !== attemptId ||
    typeof data.skillId !== "string" ||
    data.skillId.trim() === "" ||
    typeof data.skillTitle !== "string" ||
    data.skillTitle.trim() === "" ||
    !Number.isInteger(data.catalogVersion) ||
    data.catalogVersion < 1 ||
    data.status !== "completed" ||
    ![
      "not_earned",
      "not_first_pass",
      "pending",
      "processing",
      "completed",
      "failed",
    ].includes(data.xpStatus) ||
    (data.xpAmount !== null &&
      (!Number.isInteger(data.xpAmount) || data.xpAmount < 0))
  ) {
    return false;
  }
  if (
    data.totalCount !== 5 ||
    !Number.isInteger(data.correctCount) ||
    data.correctCount < 0 ||
    data.correctCount > data.totalCount ||
    data.passingScore !== 80 ||
    typeof data.passed !== "boolean" ||
    data.passed !==
      data.correctCount * 100 >= data.totalCount * data.passingScore ||
    typeof data.completedAt !== "string" ||
    !Number.isFinite(Date.parse(data.completedAt))
  ) {
    return false;
  }
  if (
    !Array.isArray(data.questions) ||
    data.questions.length !== data.totalCount
  ) {
    return false;
  }
  for (let index = 0; index < data.questions.length; index++) {
    const question = data.questions[index];
    if (!question || typeof question !== "object" || Array.isArray(question)) {
      return false;
    }
    if (
      question.ordinal !== index + 1 ||
      typeof question.prompt !== "string" ||
      question.prompt.trim() === "" ||
      question.answerMode !== "single" ||
      !Array.isArray(question.choices) ||
      question.choices.length !== 3 ||
      !question.choices.every(
        (choice) => typeof choice === "string" && choice.trim() !== "",
      )
    ) {
      return false;
    }
    const answer = question.answer;
    if (!answer || typeof answer !== "object" || Array.isArray(answer)) {
      return false;
    }
    if (
      !Array.isArray(answer.selectedChoices) ||
      answer.selectedChoices.length !== 1 ||
      ![0, 1, 2].includes(answer.selectedChoices[0]) ||
      !Array.isArray(question.correctChoices) ||
      question.correctChoices.length !== 1 ||
      ![0, 1, 2].includes(question.correctChoices[0])
    ) {
      return false;
    }
    const selectedIndex = answer.selectedChoices[0];
    const correctIndex = question.correctChoices[0];
    const isCorrect = selectedIndex === correctIndex;
    if (
      typeof answer.isCorrect !== "boolean" ||
      answer.isCorrect !== isCorrect
    ) {
      return false;
    }
    if (
      typeof question.explanation !== "string" ||
      question.explanation.trim() === "" ||
      !Array.isArray(question.choiceExplanations) ||
      question.choiceExplanations.length !== question.choices.length ||
      !question.choiceExplanations.every(
        (explanations) =>
          typeof explanations === "string" && explanations.trim() !== "",
      )
    ) {
      return false;
    }
  }
  const verifiedCorrectCount = data.questions.filter(
    (question) => question.answer.isCorrect,
  ).length;
  if (verifiedCorrectCount !== data.correctCount) {
    return false;
  }
  return true;
}

function QuizResultPage() {
  const { attemptId } = useParams();

  return <QuizResultContent key={attemptId ?? ""} attemptId={attemptId} />;
}

function QuizResultContent({ attemptId }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(attemptId));
  const [loadError, setLoadError] = useState(attemptId ? "" : "缺少測驗識別碼");
  const [retryCount, setRetryCount] = useState(0);

  // ============= 建立 useEffect 與依賴陣列 =============
  useEffect(() => {
    let ignore = false;

    if (!attemptId) {
      return;
    }

    async function loadResult() {
      try {
        const data = await getQuizResult(attemptId);
        if (ignore) {
          return;
        }
        if (!isValidQuizResult(data, attemptId)) {
          throw new Error("正式測驗結果資料格式不正確");
        }
        setResult(data);
        notifyMemberStateUpdated();
      } catch (error) {
        if (ignore) {
          return;
        }
        setLoadError(error?.message || "載入測驗結果失敗");
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }
    loadResult();
    return () => {
      ignore = true;
    };
  }, [attemptId, retryCount]);

  const xpStatus = result?.xpStatus;
  useEffect(() => {
    if (!["pending", "processing"].includes(xpStatus)) {
      return undefined;
    }
    let ignore = false;
    let timer;
    const startedAt = Date.now();
    async function refreshXpStatus() {
      try {
        const data = await getQuizResult(attemptId);
        if (ignore) return;
        if (!isValidQuizResult(data, attemptId)) return;
        setResult(data);
        if (data.xpStatus === "completed") {
          notifyMemberStateUpdated();
        }
        if (
          ["pending", "processing"].includes(data.xpStatus)
          && Date.now() - startedAt < XP_STATUS_POLL_WINDOW_MS
        ) {
          timer = setTimeout(refreshXpStatus, XP_STATUS_POLL_INTERVAL_MS);
        }
      } catch {
        if (!ignore && Date.now() - startedAt < XP_STATUS_POLL_WINDOW_MS) {
          timer = setTimeout(refreshXpStatus, XP_STATUS_POLL_INTERVAL_MS);
        }
      }
    }
    timer = setTimeout(refreshXpStatus, XP_STATUS_INITIAL_POLL_DELAY_MS);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [attemptId, xpStatus]);

  function handleRetry() {
    if (!attemptId) {
      return;
    }
    setResult(null);
    setIsLoading(true);
    setLoadError("");
    setRetryCount((prev) => prev + 1);
  }

  function handleRestart() {
    if (!result) {
      return;
    }
    navigate(`/learn/${encodeURIComponent(result.skillId)}`);
  }

  function handleReturnToSkillMap() {
    const unlockedSkills = state?.newlyUnlockedSkills;
    if (
      result?.passed &&
      Array.isArray(unlockedSkills) &&
      unlockedSkills.length > 0
    ) {
      // Replace the result history entry so going back cannot replay this unlock.
      navigate("/skillmap", {
        replace: true,
        state: { newlyUnlockedSkills: unlockedSkills },
      });
      return;
    }

    navigate("/skillmap");
  }

  if (isLoading) {
    return (
      <section className="quiz-result-page">
        <div className="quiz-result-container">
          <h2 className="quiz-result-title">正在載入測驗結果...</h2>
          <p className="quiz-result-description">正在取得正式成績與解析</p>
        </div>
      </section>
    );
  }

  if (loadError || !result) {
    return (
      <section className="quiz-result-page">
        <div className="quiz-result-container">
          <h2 className="quiz-result-title">無法載入測驗結果</h2>
          <p className="quiz-result-description">
            {loadError || "載入測驗結果失敗"}
          </p>
          <div className="quiz-result-change">
            {attemptId && (
              <button
                type="button"
                className="quiz-result-retry-button"
                onClick={handleRetry}
              >
                重新載入
                <Refresh />
              </button>
            )}
            <button
              type="button"
              className="quiz-result-back-button"
              onClick={handleReturnToSkillMap}
            >
              返回技能樹
              <ArrowRight />
            </button>
          </div>
        </div>
      </section>
    );
  }

  const correctCount = result.correctCount;
  const totalQuestions = result.totalCount;
  const isPassed = result.passed;
  const canRetry = !isPassed;
  const hasNewlyUnlockedSkills =
    Array.isArray(state?.newlyUnlockedSkills) &&
    state.newlyUnlockedSkills.length > 0;
  const accuracy = Math.round((correctCount / totalQuestions) * 100);
  const earnedXp = result.xpStatus === "completed" ? result.xpAmount : null;
  const xpMessage =
    result.xpStatus === "completed"
      ? "+" + result.xpAmount + " XP 已入帳"
      : result.xpStatus === "pending" || result.xpStatus === "processing"
        ? "首次通過，XP 正在入帳。"
        : result.xpStatus === "failed"
          ? "首次通過，但 XP 尚未完成入帳。"
          : result.xpStatus === "not_first_pass"
            ? "此節點的 XP 僅在首次通過時發放。"
            : "本次未達通過標準，沒有獲得 XP。";

  return (
    <section className="quiz-result-page">
      <div className="quiz-result-container">
        <header className="quiz-result-top">
          <div className="quiz-result-top-row">
            <span className="quiz-result-skill">
              QUEST QUIZ · {result.skillId}
            </span>
            <span>
              第 {totalQuestions} / {totalQuestions} 題
            </span>
            <span className="quiz-result-top-correct">
              答對 {correctCount} 題
            </span>
            <button
              type="button"
              className="quiz-result-review-button"
              onClick={handleRestart}
            >
              <OpenBook />
              回顧教學
            </button>
          </div>
          <div
            className="quiz-result-progress"
            role="progressbar"
            aria-label="測驗完成進度"
            aria-valuenow={totalQuestions}
            aria-valuemin={0}
            aria-valuemax={totalQuestions}
          />
        </header>
        <div
          className={`quiz-result-summary ${isPassed ? "passed" : "failed"}`}
        >
          <div className={`quiz-result-icon ${isPassed ? "passed" : "failed"}`}>
            <Trophy />
          </div>
          {isPassed && (
            <div className="quiz-result-stars" aria-hidden="true">
              ★★★
            </div>
          )}
          <h2 className="quiz-result-title">
            {isPassed ? "試煉通過！" : "挑戰未通過"}
          </h2>
          <div className="quiz-result-description">
            <p>
              {isPassed
                ? `恭喜完成 ${result.skillId}「${result.skillTitle}」試煉${hasNewlyUnlockedSkills ? "，已解鎖下一關！" : "！"}`
                : `已完成 ${result.skillId}「${result.skillTitle}」試煉。`}
            </p>
          </div>
          <div className="quiz-result-stats">
            <div>
              <strong>
                {correctCount} / {totalQuestions}
              </strong>
              <span>答對題數</span>
            </div>
            <div>
              <strong>
                {accuracy}
                <strong className="percent">%</strong>
              </strong>
              <span>正確率</span>
            </div>
            <div>
              <strong>{earnedXp === null ? "—" : `+${earnedXp} XP`}</strong>
              <span>獲得經驗</span>
            </div>
          </div>
          <p className="quiz-result-xpCount" role="status">
            {xpMessage}
          </p>
        </div>
        <QuizAnswerList questions={result.questions} />
        <div className="quiz-result-change">
          {canRetry && (
            <button
              className="quiz-result-retry-button"
              type="button"
              onClick={handleRestart}
            >
              重新挑戰
              <Refresh />
            </button>
          )}
          <button
            type="button"
            className="quiz-result-back-button"
            onClick={handleReturnToSkillMap}
          >
            返回學習地圖
            <Map />
          </button>
        </div>
      </div>
    </section>
  );
}

export default QuizResultPage;
