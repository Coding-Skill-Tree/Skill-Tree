import { useEffect, useState } from "react";
import "./RecentActivity.css";
import { getMemberLearningHistory } from "../../../../services/progress.js";
import { xpRewards } from "../../data/xpReward.js";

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

        setData(response.items);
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
        <ol className="activity-list">
          {loading ? (
            <div>載入中...</div>
          ) : errorMsg ? (
            <div>{errorMsg}</div>
          ) : data.length > 0 ? (
            data.map(
              ({
                activityId,
                activityType,
                skillId,
                skillTitle,
                completedAt,
              }) => (
                <li key={activityId}>
                  <span className="activity-marker" aria-hidden="true" />
                  <div className="activity-item">
                    <strong>{skillTitle}</strong>
                    <span>
                      {activityType}・
                      {new Date(completedAt).toLocaleDateString("zh-TW")}
                    </span>
                  </div>
                  <span className="activity-xp">+{xpRewards[skillId]}XP</span>
                </li>
              ),
            )
          ) : (
            <div>沒有任何紀錄，趕快去挑戰吧！👻</div>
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
