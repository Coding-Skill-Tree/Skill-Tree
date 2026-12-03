import { useEffect, useState } from "react";
import "./RecentActivity.css";
import { searchLearningRecord } from "../../service/learningService.js";
import { activityItems } from "../../data/activityItems";
import { xpRewards } from "../../data/xpReward.js";
import { mockUsers } from "../../data/mockData.js";

const RecentActivity = () => {
  // 取得目前登入會員
  const member = mockUsers["Alice"];
  // 如果 member 存在，就讀取 member.userId
  // 如果 member 是 null 或 undefined，就直接回傳 undefined
  const userId = member?.userId;
  // 保存學習紀錄的查詢
  const [data, setData] = useState([]);
  // 保存錯誤訊息
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    // 會員不存在時，不執行查詢
    if (!userId) {
      setData([]);
      setErrorMsg("此會員不存在");
      return;
    }
    const result = searchLearningRecord(userId);
    if (result.success) {
      setData(result.data);
      setErrorMsg("");
    } else {
      setErrorMsg(result.message || "學習紀錄查詢失敗");
      setData([]);
    }
  }, [userId]);

  // 顯示會員不存在：undefined 是 Falsy（假值），所以加上 ! 之後就變成 true
  if (!member) {
    return (
      <article className="panel-card activity-panel">
        <div>Error: 此會員不存在</div>
      </article>
    );
  }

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
          {errorMsg ? (
            <li>{errorMsg}</li>
          ) : data.length > 0 ? (
            data.map(({ eventId, activityId, skillNodeId, completedAt }) => (
              <li key={eventId}>
                <span className="activity-marker" aria-hidden="true" />
                <div className="activity-item">
                  <strong>{activityItems[activityId]}</strong>
                  <span>
                    {skillNodeId}・{completedAt.toLocaleDateString("zh-TW")}
                  </span>
                </div>
                <span className="activity-xp">+{xpRewards[skillNodeId]}XP</span>
              </li>
            ))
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
