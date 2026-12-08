import { useEffect, useState } from "react";
import "./RecentActivity.css";
import { getMemberLearningHistory } from "../../../../services/progress.js";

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

const RecentActivity = () => {
  // 保存學習紀錄的查詢
  const [data, setData] = useState([]);
  // 保存錯誤訊息
  const [errorMsg, setErrorMsg] = useState("");
  // 紀錄Loading 狀態
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function getLearningRecords() {
      setLoading(true);

      try {
        const response = await getMemberLearningHistory();

        if (!isMounted) return;

        setData(normalizeHistoryItems(response));
        setErrorMsg("");
      } catch (err) {
        if (!isMounted) return;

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
  }, []);

  return (
    <article className="panel-card activity-panel">
      <div>
        <header className="panel-heading">
          <div>
            <h2>近期學習紀錄</h2>
          </div>
          <span className="text-link">本週</span>
        </header>
        <ol className="activity-list" aria-busy={loading}>
          {loading ? (
            <li className="activity-message" role="status">
              載入中...
            </li>
          ) : errorMsg ? (
            <li className="activity-message" role="alert">
              {errorMsg}
            </li>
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
            <div className="activity-message">
              沒有任何紀錄，趕快去挑戰吧！👻
            </div>
          )}
        </ol>
      </div>
      <a href="#" className="watch-all-activity">
        → 查看全部
      </a>
    </article>
  );
};

export default RecentActivity;
