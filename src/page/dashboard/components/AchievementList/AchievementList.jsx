import { useEffect, useState } from "react";
import { ApiRequestError } from "../../../../services/api.js";
import { getMemberAchievements } from "../../service/achievementService.js";
import "./AchievementList.css";

const ACHIEVEMENT_ICONS = Object.freeze({
  "first-steps": "✦",
  "learning-beginner": "↗",
  "steady-growth": "⌁",
  "keep-improving": "✦",
  "skill-explorer": "✦",
});

function formatEarnedDate(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "取得時間未知";
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium" }).format(date);
}

function normalizeAchievements(response) {
  if (!Array.isArray(response?.items)) {
    throw new Error("成就 API 回應格式無效");
  }
  if (
    response.items.some(
      (item) =>
        typeof item?.id !== "string" ||
        typeof item?.name !== "string" ||
        typeof item?.description !== "string" ||
        !["locked", "earned"].includes(item?.status) ||
        (item.status === "earned"
          ? typeof item.earnedAt !== "string" ||
            !Number.isFinite(Date.parse(item.earnedAt))
          : item.earnedAt !== null),
    )
  ) {
    throw new Error("成就資料格式無效");
  }
  return response.items;
}

const AchievementList = ({ onUnauthorized }) => {
  const [achievements, setAchievements] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);
  const [isAtBottom, setIsAtBottom] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadAchievements() {
      setIsLoading(true);
      setErrorMessage("");
      setAchievements(null);
      try {
        const response = await getMemberAchievements();
        if (isMounted) setAchievements(normalizeAchievements(response));
      } catch (error) {
        if (!isMounted) return;
        if (error instanceof ApiRequestError && error.status === 401) {
          onUnauthorized();
          return;
        }
        setErrorMessage("成就資料暫時無法載入，請稍後重試。");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadAchievements();
    return () => {
      isMounted = false;
    };
  }, [reloadCount, onUnauthorized]);

  function handleScroll(event) {
    const element = event.currentTarget;
    setIsAtBottom(
      element.scrollTop + element.clientHeight >= element.scrollHeight - 1,
    );
  }

  const hasAchievements =
    !isLoading && !errorMessage && achievements?.length > 0;

  return (
    <article className="panel-card achievement-panel">
      <header className="panel-heading">
        <div>
          <h2>我的成就</h2>
        </div>
        {hasAchievements && (
          <span className="achievement-count" aria-live="polite">
            已取得{" "}
            {achievements.filter((item) => item.status === "earned").length} /{" "}
            {achievements.length} 項
          </span>
        )}
      </header>
      <div
        className={`achievement-wrapper ${isAtBottom ? "at-bottom" : errorMessage || isLoading ? "at-bottom" : ""}`}
        onScroll={handleScroll}
        aria-busy={isLoading}
      >
        <div className="achievement-grid">
          {isLoading ? (
            <p className="achievement-message" role="status">
              載入成就中...
            </p>
          ) : errorMessage ? (
            <div className="achievement-message" role="alert">
              <p>{errorMessage}</p>
              <button
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setReloadCount((count) => count + 1);
                }}
              >
                重新載入
              </button>
            </div>
          ) : hasAchievements ? (
            achievements.map((item) => (
              <div
                className={`achievement-card ${item.status === "earned" ? "" : "uneatned"}`}
                data-status={item.status}
                key={item.id}
              >
                <span className="achievement-icon" aria-hidden="true">
                  {ACHIEVEMENT_ICONS[item.id] ?? "✦"}
                </span>
                <div>
                  <strong>{item.name}</strong>
                  <p>{item.description}</p>
                  <small className="achievement-status">
                    {item.status === "earned"
                      ? `已取得・${formatEarnedDate(item.earnedAt)}`
                      : "尚未取得"}
                  </small>
                </div>
              </div>
            ))
          ) : (
            <p className="achievement-message">目前沒有成就資料。</p>
          )}
        </div>
      </div>
    </article>
  );
};

export default AchievementList;
