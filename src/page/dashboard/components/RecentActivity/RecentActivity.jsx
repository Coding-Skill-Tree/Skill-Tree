import { useEffect, useState } from "react";
import "./RecentActivity.css";
import { getMemberLearningHistory } from "../../../../services/progress.js";
import { ApiRequestError } from "../../../../services/api.js";
import { loadDashboardData, readDashboardData } from "../../service/dashboardCache.js";
import emptyIcon from "../../../../assets/empty-icon.png";

function normalizeHistoryItems(response) {
  if (!Array.isArray(response?.items)) {
    throw new Error("學習紀錄回應格式無效");
  }

  const items = response.items;
  if (
    items.some(
      (item) =>
        typeof item?.activityId !== "string" ||
        typeof item?.skillTitle !== "string" ||
        typeof item?.completedAt !== "string" ||
        !Number.isFinite(Date.parse(item.completedAt)),
    )
  ) {
    throw new Error("學習紀錄內容格式無效");
  }

  return [...items].sort(
    (left, right) =>
      Date.parse(right.completedAt) - Date.parse(left.completedAt) ||
      right.activityId.localeCompare(left.activityId),
  );
}

function formatActivityDate(value) {
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

const RecentActivity = ({ memberId, revision, onUnauthorized } = {}) => {
  const cached = readDashboardData(memberId, "history");
  // 保存學習紀錄的查詢
  const [data, setData] = useState(cached ?? []);
  // 保存錯誤訊息
  const [errorMsg, setErrorMsg] = useState("");
  // 紀錄Loading 狀態
  const [loading, setLoading] = useState(cached === undefined);

  useEffect(() => {
    let isMounted = true;

    async function getLearningRecords() {
      const cachedHistory = readDashboardData(memberId, "history");
      setLoading(cachedHistory === undefined);

      try {
        const items = await loadDashboardData(memberId, "history", async () =>
          normalizeHistoryItems(await getMemberLearningHistory()),
        );

        if (!isMounted) return;

        setData(items);
        setErrorMsg("");
      } catch (err) {
        if (!isMounted) return;

        if (err instanceof ApiRequestError && err.status === 401 && onUnauthorized) {
          onUnauthorized();
          return;
        }
        if (cachedHistory !== undefined) return;
        console.error("取得資料失敗：", err.message);
        setErrorMsg("取得資料失敗");
        setData([]);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    getLearningRecords();

    return () => {
      isMounted = false;
    };
  }, [memberId, revision, onUnauthorized]);

  return (
    <article className="panel-card activity-panel">
      <div>
        <header className="panel-heading recent-activity">
          <div>
            <h2>近期學習紀錄</h2>
          </div>
        </header>
        <ol className="activity-list" aria-busy={loading}>
          {loading ? (
            <div className="activity-message" role="status">
              載入中...
            </div>
          ) : errorMsg ? (
            <div className="activity-message" role="alert">
              {errorMsg}
            </div>
          ) : data.length > 0 ? (
            data.map(
              ({
                activityId,
                activityType,
                skillTitle,
                completedAt,
                result,
              }) => (
                <li key={activityId}>
                  <span className="activity-marker" aria-hidden="true" />
                  <div className="activity-item">
                    <strong>{skillTitle}</strong>
                    <span>
                      {activityType === "quiz_attempt" ? "測驗" : activityType}
                      ・{formatActivityDate(completedAt)}
                      {Number.isInteger(result?.correctCount) &&
                      Number.isInteger(result?.totalQuestions)
                        ? `・答對 ${result.correctCount}/${result.totalQuestions}`
                        : ""}
                    </span>
                  </div>
                  <span
                    className="activity-status"
                    data-status={
                      result?.passed === true
                        ? "passed"
                        : result?.passed === false
                          ? "failed"
                          : "complete"
                    }
                  >
                    {result?.passed === true
                      ? "通過"
                      : result?.passed === false
                        ? "未通過"
                        : "已完成"}
                  </span>
                </li>
              ),
            )
          ) : (
            <li className="activity-message activity-empty">
              <img src={emptyIcon} alt="seed" />
              沒有任何紀錄，趕快去挑戰吧！
            </li>
          )}
        </ol>
      </div>
    </article>
  );
};

export default RecentActivity;
