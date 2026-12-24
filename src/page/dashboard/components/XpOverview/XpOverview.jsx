import { useEffect, useState } from "react";
import { ApiRequestError } from "../../../../services/api.js";
import "./XpOverview.css";
import { getMemberXp } from "../../service/memberXpService.js";

const XpOverview = ({ onUnauthorized }) => {
  const [totalXp, setTotalXp] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadXp() {
      setIsLoading(true);
      setErrorMessage("");
      try {
        const currentXp = await getMemberXp();
        if (isMounted) setTotalXp(currentXp);
      } catch (error) {
        if (!isMounted) return;
        if (error instanceof ApiRequestError && error.status === 401) {
          onUnauthorized();
          return;
        }
        setErrorMessage("XP 資料暫時無法載入，請稍後重試。");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    function handleXpUpdate() {
      void loadXp();
    }

    void loadXp();
    window.addEventListener("xp-updated", handleXpUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("xp-updated", handleXpUpdate);
    };
  }, [reloadCount, onUnauthorized]);

  return (
    <article className="summary-card xp-card">
      <div className="card-topline">
        <span className="summary-icon xp-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="m10 17 5-6h-3l.5-4.5L8 13h3l-1 4Zm-2 5 1-7H4l9-13h2l-1 7h6L9 22H8Z" />
          </svg>
        </span>
        <span className="eyebrow">累積經驗值</span>
      </div>
      <p className="summary-number">
        {isLoading && totalXp === null ? "—" : (totalXp ?? "—")}
        <span>XP</span>
      </p>
      {errorMessage ? (
        <div className="xp-message" role="alert">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setReloadCount((count) => count + 1)}
          >
            重新載入
          </button>
        </div>
      ) : isLoading ? (
        <p className="xp-message" role="status">
          正在載入已入帳 XP…
        </p>
      ) : (
        <p className="xp-message">目前會員已入帳的累積 XP</p>
      )}
    </article>
  );
};

export default XpOverview;
