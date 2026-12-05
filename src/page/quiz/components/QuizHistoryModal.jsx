import "./QuizHistoryModal.css";
import { Xmark } from "iconoir-react";
import { CheckCircle, XmarkCircle } from "iconoir-react";
import { PageEdit } from "iconoir-react";
import { FastArrowDownSquareSolid } from "iconoir-react";
import { useState, useEffect } from "react";
import { getMemberHistory } from "../../../services/progress";

function QuizHistoryModal({ skillId, skillTitle, onClose }) {
  const [historyRecords, setHistoryRecords] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function fetchHistory() {
      try {
        const data = await getMemberHistory(skillId, 10);
        if (ignore) {
          return;
        }
        setHistoryRecords(data.items);
        setNextCursor(data.nextCursor);
      } catch (error) {
        if (!ignore) {
          setError(error?.message || "歷史紀錄載入失敗");
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }
    fetchHistory();

    return () => {
      ignore = true;
    };
  }, [skillId]);

  async function handleLoadMore() {
    if (!nextCursor || isLoadingMore) {
      return;
    }
    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const data = await getMemberHistory(skillId, 10, nextCursor);
      setHistoryRecords((prev) => [...prev, ...data.items]);
      setNextCursor(data.nextCursor);
    } catch (error) {
      setLoadMoreError(error?.message || "載入更多失敗");
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <div className="quiz-history-modal">
      <div className="quiz-history-content">
        <header className="quiz-history-header">
          <span>{skillId}</span>

          <button
            type="button"
            aria-label="關閉歷史紀錄視窗"
            className="quiz-history-close"
            onClick={onClose}
          >
            <Xmark />
          </button>
        </header>

        <h2>歷史測驗紀錄</h2>
        <p>查看{skillTitle}的歷次測驗成績</p>

        <section className="quiz-history-records">
          <div className="quiz-history-records-header">
            <h3>測驗紀錄</h3>
            <span>已載入 {historyRecords.length} 筆</span>
          </div>

          {isLoading ? (
            <p>正在載入歷史紀錄...</p>
          ) : error ? (
            <p>{error}</p>
          ) : historyRecords.length === 0 ? (
            <div className="quiz-history-empty">
              <PageEdit />
              <p>目前沒有測驗紀錄</p>
              <p>完成第一次測驗後，紀錄就會顯示在這裡。</p>
            </div>
          ) : (
            historyRecords.map((record) => (
              <div className="quiz-history-card" key={record.activityId}>
                <div className="quiz-history-card-header">
                  <h4>
                    測驗日期：
                    {new Date(record.completedAt).toLocaleDateString("zh-TW")}
                  </h4>
                  <p
                    className={`quiz-history-status ${
                      record.result.passed
                        ? "quiz-history-passed"
                        : "quiz-history-failed"
                    }`}
                  >
                    {record.result.passed ? <CheckCircle /> : <XmarkCircle />}
                    {record.result.passed ? "已通過" : "未通過"}
                  </p>
                </div>
                <p>
                  測驗分數：{record.result.correctCount} /{" "}
                  {record.result.totalQuestions}
                </p>
              </div>
            ))
          )}
          {nextCursor !== null && (
            <div className="quiz-history-load">
              <button
                type="button"
                className="quiz-history-load-more"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? "載入中" : "載入更多"}
                <FastArrowDownSquareSolid />
              </button>
            </div>
          )}
          {loadMoreError && <p>{loadMoreError}</p>}
        </section>
      </div>
    </div>
  );
}

export default QuizHistoryModal;
