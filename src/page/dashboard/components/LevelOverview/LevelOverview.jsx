import { useEffect, useRef, useState } from "react";
import "./LevelOverview.css";
import { getLevelProgress } from "../../service/levelService.js";
import { addXP } from "../../service/xpService.js";
import { mockUsers, testEvent } from "../../data/mockData.js";

const LevelOverview = () => {
  //========升級通知關閉控制=========
  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const levelUpCount = useRef(0);

  // 目前使用者
  const currentId = "Alice";
  const user = mockUsers[currentId];

  // 重新渲染用的狀態
  const [refreshCount, setRefreshCount] = useState(0);

  // 監聽 XP 更新事件
  useEffect(() => {
    const handleXpUpdate = () => {
      // 讓元件重新渲染
      setRefreshCount((prev) => prev + 1);
    };

    window.addEventListener("xp-updated", handleXpUpdate);

    return () => {
      window.removeEventListener("xp-updated", handleXpUpdate);
    };
  }, []);

  // 增加 XP
  function handleAddXp() {
    const previousXp = user ? user.totalXp : 0;

    // 建立新的事件，避免 eventId 重複
    const newEvent = {
      ...testEvent,
      eventId: `event-${Date.now()}`,
    };

    // 發放 XP
    const newTotalXp = addXP(newEvent);

    // 發放失敗就不執行升級判斷
    if (newTotalXp === 0) return;

    // 判斷更新前後的等級
    const previousLevel = getLevelProgress(previousXp).currentLevel.level;
    const afterLevel = getLevelProgress(newTotalXp).currentLevel.level;

    // 判斷是否升級
    if (afterLevel > previousLevel) {
      levelUpCount.current += 1;
      setIsVisible(true);
      setIsClosing(false);
    }
  }

  //========顯示等級資訊=============
  // 用mockUser的totalXp來測試
  const totalXp = user ? user.totalXp : 0;
  // 回傳等級進度表所需的物件
  const levelProgress = getLevelProgress(totalXp);
  // 如果沒有取得有效的等級資料，顯示錯誤畫面
  if (!levelProgress) {
    return (
      <article className="summary-card level-card error-message">
        <p>等級資料異常，請稍後再試</p>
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
      </div>
      <p className="level-number">
        <span>Lv. {currentLevel.level}</span>
        <span>{currentLevel.name}</span>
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
          className="progress-level"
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
      <button onClick={handleAddXp}>測試增加 XP</button>

      {isVisible && (
        <div className="level-up-notification-bg" key={levelUpCount.current}>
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
