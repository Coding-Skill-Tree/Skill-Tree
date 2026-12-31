import { useEffect, useState } from "react";
import { loadDashboardData, readDashboardData } from "../../service/dashboardCache.js";
import { notifyMemberStateUpdated } from "../../../../services/memberStateEvents.js";
import { ApiRequestError } from "../../../../services/api.js";
import { getMemberAchievements } from "../../service/achievementService.js";
import firstSteps from "../../../../assets/初次啟程.png";
import learningBeginner from "../../../../assets/404.png";
import steadyGrowth from "../../../../assets/穩定成長.png";
import keepImproving from "../../../../assets/持續精進.png";
import skillExplorer from "../../../../assets/404.png";
import learningMilestone from "../../../../assets/學習有成.png";
import steadyPractice from "../../../../assets/日積月累.png";
import skilledPractitioner from "../../../../assets/熟能生巧.png";
import frontendExpert from "../../../../assets/前端專家.png";
import skillTreeComplete from "../../../../assets/技能樹全通關.png";
import explorationStart from "../../../../assets/探索起步.png";
import skillAdventurer from "../../../../assets/技能探索家.png";
import Notfound from "../../../../assets/404.png";
import "./AchievementList.css";

const ACHIEVEMENT_REFRESH_INTERVAL_MS = 3_000;

const ACHIEVEMENT_ICONS = Object.freeze({
  "first-steps": firstSteps,
  "steady-growth": steadyGrowth,
  "learning-beginner": learningBeginner,
  "skill-explorer": skillExplorer,
  "keep-improving": keepImproving,
  "exploration-start": explorationStart,
  "skill-adventurer": skillAdventurer,
  "learning-milestone": learningMilestone,
  "steady-practice": steadyPractice,
  "skilled-practitioner": skilledPractitioner,
  "frontend-expert": frontendExpert,
  "skill-tree-complete": skillTreeComplete,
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

const AchievementList = ({ onUnauthorized, memberId, revision }) => {
  const cached = readDashboardData(memberId, "achievements");
  const [achievements, setAchievements] = useState(cached?.items ?? null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(cached === undefined);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    let refreshTimer;

    function scheduleRefresh() {
      refreshTimer = setTimeout(() => {
        if (document.visibilityState === "hidden") {
          scheduleRefresh();
          return;
        }
        void loadAchievements({ background: true });
      }, ACHIEVEMENT_REFRESH_INTERVAL_MS);
    }

    async function loadAchievements({ background = false } = {}) {
      const cachedAchievements = readDashboardData(memberId, "achievements");
      if (!background) {
        setIsLoading(cachedAchievements === undefined);
        setErrorMessage("");
      }
      try {
        const { items, hasPendingXp } = await loadDashboardData(
          memberId,
          "achievements",
          async () => {
            const response = await getMemberAchievements();
            return { items: normalizeAchievements(response), hasPendingXp: response.hasPendingXp };
          },
          { force: background },
        );
        if (!isMounted) return;
        setAchievements(items);
        if (hasPendingXp) {
          scheduleRefresh();
        }
        if (background && !hasPendingXp && memberId != null) {
          notifyMemberStateUpdated();
        }
      } catch (error) {
        if (!isMounted) return;
        if (error instanceof ApiRequestError && error.status === 401) {
          onUnauthorized();
          return;
        }
        if (background) {
          scheduleRefresh();
          return;
        }
        if (cachedAchievements !== undefined) {
          if (cachedAchievements.hasPendingXp) scheduleRefresh();
          return;
        }
        setErrorMessage("成就資料暫時無法載入，請稍後重試。");
      } finally {
        if (isMounted && !background) setIsLoading(false);
      }
    }

    void loadAchievements();
    return () => {
      isMounted = false;
      if (refreshTimer !== undefined) clearTimeout(refreshTimer);
    };
  }, [reloadCount, onUnauthorized, memberId, revision]);

  const hasAchievements =
    !isLoading && !errorMessage && achievements?.length > 0;

  return (
    <article className="panel-card">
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
      <div className="achievement-wrapper" aria-busy={isLoading}>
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
                  <img
                    src={ACHIEVEMENT_ICONS[item.id] ?? Notfound}
                    alt={item.name ?? `Notfond`}
                  />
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
