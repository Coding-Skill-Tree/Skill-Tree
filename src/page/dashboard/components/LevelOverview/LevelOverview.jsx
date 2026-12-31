import { useEffect, useRef, useState } from "react";
import { ApiRequestError } from "../../../../services/api.js";
import "./LevelOverview.css";
import {
  getLevelProgress,
  hasLeveledUp,
} from "../../service/levelService.js";
import { getMemberXp } from "../../service/memberXpService.js";
import { loadDashboardData, readDashboardData } from "../../service/dashboardCache.js";

const LevelOverview = ({ onUnauthorized, memberId, revision }) => {
  //========升級通知關閉控制=========
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [levelUpCount, setLevelUpCount] = useState(0);
  const cachedXp = readDashboardData(memberId, "xp");
  const [totalXp, setTotalXp] = useState(cachedXp ?? null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(cachedXp === undefined);
  const [reloadCount, setReloadCount] = useState(0);
  const previousXp = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function loadXp(force = false) {
      const cached = readDashboardData(memberId, "xp");
      setIsLoading(cached === undefined);
      setErrorMessage("");
      try {
        const currentXp = await loadDashboardData(memberId, "xp", getMemberXp, { force });
        if (!isMounted) return;
        if (previousXp.current !== null && hasLeveledUp(previousXp.current, currentXp)) {
          setLevelUpCount((count) => count + 1);
          setIsVisible(true);
          setIsClosing(false);
        }
        previousXp.current = currentXp;
        setTotalXp(currentXp);
      } catch (error) {
        if (!isMounted) return;
        if (error instanceof ApiRequestError && error.status === 401) {
          onUnauthorized();
          return;
        }
        if (cached === undefined) {
          setErrorMessage("等級資料暫時無法載入，請稍後重試。");
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    function handleXpUpdate() {
      void loadXp(true);
    }

    void loadXp();
    window.addEventListener("xp-updated", handleXpUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("xp-updated", handleXpUpdate);
    };
  }, [reloadCount, onUnauthorized, memberId, revision]);

  if (errorMessage) {
    return (
      <article className="summary-card level-card error-message">
        <p role="alert">{errorMessage}</p>
        <button type="button" onClick={() => setReloadCount((count) => count + 1)}>
          重新載入
        </button>
      </article>
    );
  }

  if (isLoading && totalXp === null) {
    return (
      <article className="summary-card level-card">
        <p role="status">正在載入等級資料…</p>
      </article>
    );
  }

  const levelProgress = getLevelProgress(totalXp);
  if (!levelProgress) {
    return (
      <article className="summary-card level-card error-message">
        <p role="alert">等級資料異常，請稍後再試</p>
      </article>
    );
  }

  // 目前等級
  const currentLevel = levelProgress.currentLevel;
  // 升級進度
  const levelPercent = levelProgress.levelPercent;
  // 所需經驗值
  const requiredXp = levelProgress.requiredXp;
  // 下一個等級
  const nextLevel = levelProgress.nextLevel;
  // 最高等級訊息
  const highestLevelMsg = levelProgress.highestLevelMsg;

  return (
    <article className="summary-card level-card">
      <div className="card-topline">
        <span className="eyebrow">目前等級</span>
        <span className="level-name">{currentLevel.name}</span>
      </div>
      <p className="level-number">
        <span>Lv. {currentLevel.level}</span>
      </p>
      <div className="level-progress-copy">
        <span>升級進度</span>
        <strong>{levelPercent}%</strong>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={`升級進度 ${levelPercent}%`}
        aria-valuenow={levelPercent}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span
          style={{ width: `${levelPercent}%` }}
        />
      </div>
      <p className="level-footnote">
        {highestLevelMsg ? (
          highestLevelMsg
        ) : (
          <>
            還差 <strong>{requiredXp} XP</strong> 升級為Lv. {nextLevel.level}
          </>
        )}
      </p>
      {isVisible && (
        <div className="level-up-notification-bg" key={levelUpCount}>
          <div
            className={`level-up-notification ${isClosing ? "closing" : ""}`}
            onAnimationEnd={(event) => {
              if (event.animationName === "flowDown") {
                setIsVisible(false);
                setIsClosing(false);
              }
            }}
          >
            <span className="level-up">Level up !</span>
            <span>
              恭喜你升等為<strong>Lv. {currentLevel.level}</strong>
            </span>
            <button
              className="level-up-closed-btn"
              onClick={() => setIsClosing(true)}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </article>
  );
};

export default LevelOverview;
