import { useEffect, useState } from "react";
import "./SkillProgress.css";
import { Check, OpenBook, BookLock } from "iconoir-react";
import { ApiRequestError } from "../../../../services/api.js";
import { loadSkillProgress } from "../../service/skillProgress.js";

const SkillProgress = ({ onUnauthorized }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [attempt, setAttempt] = useState(0);

  function refresh() {
    setData(null);
    setLoading(true);
    setError("");
    setAttempt((previous) => previous + 1);
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        await Promise.resolve();
        if (!active) return;
        const result = await loadSkillProgress();
        if (active) setData(result);
      } catch (loadError) {
        if (!active) return;
        if (loadError instanceof ApiRequestError && loadError.status === 401) {
          onUnauthorized();
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "進度載入失敗，請稍後重試。",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [attempt, onUnauthorized]);
  return (
    <article
      className="panel-card skill-panel"
      data-progress-revision={data?.revision}
    >
      <header className="panel-heading">
        <div>
          <h2>技能學習進度</h2>
        </div>
        {!loading && !error && data && (
          <span
            className="completion-rate"
            aria-label={`整體完成率 ${data.percent}%`}
          >
            {data.percent}
            <small>%</small>
          </span>
        )}
      </header>
      {error ? (
        <div className="skill-progress-message" role="alert">
          <p>{error}</p>
          <button type="button" onClick={refresh}>
            重新載入
          </button>
        </div>
      ) : loading || !data ? (
        <p className="skill-progress-message" role="status">
          正在載入技能進度…
        </p>
      ) : (
        <>
          <div className="skill-stats">
            <div>
              <span className="stat-symbol completed-symbol" aria-hidden="true">
                <Check />
              </span>
              <strong>{data.completed}</strong>
              <span>已完成</span>
            </div>
            <div>
              <span className="stat-symbol progress-symbol" aria-hidden="true">
                <OpenBook />
              </span>
              <strong>{data.incomplete}</strong>
              <span>未完成</span>
            </div>
            <div>
              <span className="stat-symbol locked-symbol" aria-hidden="true">
                <BookLock />
              </span>
              <strong>{data.total}</strong>
              <span>技能總數</span>
            </div>
          </div>
          {data.total === 0 ? (
            <p className="skill-progress-message">目前沒有可統計的技能。</p>
          ) : (
            <div className="category-list">
              {data.categories.map((category) => (
                <div className="category-row" key={category.id}>
                  <div className="category-label">
                    <strong>{category.name}</strong>
                    <span className="category-count">
                      {category.completed} / {category.total}{" "}
                      <span>（{category.percent}%）</span>
                    </span>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={`${category.name}完成率 ${category.percent}%`}
                    aria-valuenow={category.percent}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  >
                    <span
                      className="skill-progress-fill"
                      style={{ width: `${category.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </article>
  );
};

export default SkillProgress;
