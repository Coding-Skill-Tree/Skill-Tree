import { useEffect, useRef, useState } from "react";
import { getMemberLearningHistory } from "../../../services/progress.js";

const historyDateFormatter = new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium" });

export default function SkillHistoryModal({ skillId, skillTitle, onClose }) {
  const dialogRef = useRef(null);
  const [request, setRequest] = useState({ cursor: null });
  const [history, setHistory] = useState({ records: [], nextCursor: null, isLoading: true, error: null });
  const { records, nextCursor, isLoading, error } = history;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    let active = true;
    const { cursor } = request;

    async function loadHistory() {
      try {
        const page = await getMemberLearningHistory({ skillId, limit: 10, cursor });
        if (!Array.isArray(page?.items) || (page.nextCursor !== null && typeof page.nextCursor !== "string")) {
          throw new Error("歷史紀錄資料格式有誤。");
        }
        if (!active) return;
        setHistory((previous) => ({
          records: cursor === null ? page.items : [...previous.records, ...page.items],
          nextCursor: page.nextCursor,
          isLoading: false,
          error: null,
        }));
      } catch (requestError) {
        if (!active) return;
        const needsLogin = requestError?.status === 401;
        setHistory((previous) => ({
          ...previous,
          isLoading: false,
          error: {
            message: needsLogin ? "請先登入才能查看測驗紀錄。" : "歷史紀錄載入失敗，請重試。",
            canRetry: !needsLogin,
          },
        }));
      }
    }

    loadHistory();
    return () => { active = false; };
  }, [request, skillId]);

  function loadPage(cursor) {
    setHistory((previous) => ({ ...previous, isLoading: true, error: null }));
    setRequest({ cursor });
  }

  return (
    <dialog
      ref={dialogRef}
      className="learning-dialog skill-history-dialog"
      aria-labelledby="skill-history-heading"
      aria-describedby="skill-history-skill"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="skill-history-header">
        <h2 id="skill-history-heading">歷史測驗紀錄</h2>
        <button type="button" className="skill-history-action" onClick={onClose}>關閉</button>
      </header>
      <p id="skill-history-skill">{skillId} · {skillTitle}</p>

      {isLoading && records.length === 0 && <p role="status">正在載入歷史紀錄…</p>}
      {!isLoading && !error && records.length === 0 && <p>目前沒有測驗紀錄。</p>}
      {records.length > 0 && (
        <ol className="skill-history-records" aria-label="測驗紀錄">
          {records.map(({ activityId, completedAt, result }) => (
            <li key={activityId}>
              <time dateTime={completedAt}>{historyDateFormatter.format(new Date(completedAt))}</time>
              <span>答對 {result.correctCount} / {result.totalQuestions} 題</span>
              <strong className={result.passed ? "skill-history-passed" : "skill-history-failed"}>
                {result.passed ? "已通過" : "未通過"}
              </strong>
            </li>
          ))}
        </ol>
      )}
      {error && <p role="alert">{error.message}</p>}
      {(error ? error.canRetry : nextCursor !== null) && (
        <button
          type="button"
          className="skill-history-action"
          disabled={isLoading}
          onClick={() => loadPage(error ? request.cursor : nextCursor)}
        >
          {isLoading ? "載入中…" : error ? "重試" : "載入更多"}
        </button>
      )}
    </dialog>
  );
}
