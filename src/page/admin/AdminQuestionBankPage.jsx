import { useEffect, useRef, useState } from "react";
import { deleteAdminQuestion, getAdminQuestionOptions, listAdminQuestions } from "../../services/adminQuestions";
import {
  readAdminQuestionListCache,
  readAdminQuestionOptionsCache,
  saveAdminQuestionListCache,
  saveAdminQuestionOptionsCache,
} from "../../services/adminQuestionBankCache";
import AdminIcon from "./AdminIcon";
import AdminLayout from "./AdminLayout";

const PAGE_SIZE = 8;
const PAGE_SIZE_OPTIONS = [8, 20, 50, 100];

function readInitialSearchState() {
  const params = new URLSearchParams(window.location.search);
  const requestedPage = Number(params.get("page"));
  const requestedPageSize = Number(params.get("pageSize"));
  return {
    keyword: params.get("keyword") || "",
    categoryId: params.get("categoryId") || "",
    status: ["draft", "published"].includes(params.get("status")) ? params.get("status") : "",
    sortOrder: params.get("sortOrder") === "asc" ? "asc" : "desc",
    page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
    pageSize: PAGE_SIZE_OPTIONS.includes(requestedPageSize) ? requestedPageSize : PAGE_SIZE,
  };
}

function makeSearchKey({ keyword, categoryId, status, sortOrder, page, pageSize }, admin) {
  return JSON.stringify({
    adminId: admin?.adminId || admin?.username || "admin",
    keyword: keyword.trim(), categoryId, status, sortOrder, page, pageSize,
  });
}

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

// 頁數多時固定保留首末頁和目前頁附近頁碼，避免分頁列被擠出畫面
function getPageItems(page, pageCount) {
  if (pageCount <= 5) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const visiblePages = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((pageNumber) => pageNumber >= 1 && pageNumber <= pageCount)
    .sort((left, right) => left - right);
  const items = [];
  visiblePages.forEach((pageNumber, index) => {
    if (index > 0 && pageNumber - visiblePages[index - 1] > 1) items.push(`ellipsis-${pageNumber}`);
    items.push(pageNumber);
  });
  return items;
}

function Status({ value }) {
  const draft = value === "draft";
  return <span className={`question-status${draft ? " is-draft" : ""}`}><span />{draft ? "草稿" : "已發布"}</span>;
}

export default function AdminQuestionBankPage({ admin, onLogout }) {
  const [initialState] = useState(readInitialSearchState);
  const initialSearchKey = makeSearchKey(initialState, admin);
  const [initialCachedData] = useState(() => readAdminQuestionListCache(initialSearchKey));
  const [initialCachedCategories] = useState(readAdminQuestionOptionsCache);
  const skipInitialListRequest = useRef(Boolean(initialCachedData));
  const skipInitialOptionsRequest = useRef(Boolean(initialCachedCategories));
  const [keyword, setKeyword] = useState(initialState.keyword);
  const [debouncedKeyword, setDebouncedKeyword] = useState(initialState.keyword.trim());
  const [categoryId, setCategoryId] = useState(initialState.categoryId);
  const [status, setStatus] = useState(initialState.status);
  const [sortOrder, setSortOrder] = useState(initialState.sortOrder);
  const [pageSize, setPageSize] = useState(initialState.pageSize);
  const [page, setPage] = useState(initialState.page);
  const [categories, setCategories] = useState(initialCachedCategories ?? []);
  const [data, setData] = useState(initialCachedData);
  const [loading, setLoading] = useState(!initialCachedData);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const hasFilters = Boolean(keyword.trim()) || Boolean(categoryId) || Boolean(status)
    || sortOrder !== "desc" || pageSize !== PAGE_SIZE;
  const searchKey = makeSearchKey({ keyword: debouncedKeyword, categoryId, status, sortOrder, page, pageSize }, admin);

  useEffect(() => {
    const params = new URLSearchParams();
    if (keyword.trim()) params.set("keyword", keyword.trim());
    if (categoryId) params.set("categoryId", categoryId);
    if (status) params.set("status", status);
    if (sortOrder !== "desc") params.set("sortOrder", sortOrder);
    if (page !== 1) params.set("page", String(page));
    if (pageSize !== PAGE_SIZE) params.set("pageSize", String(pageSize));
    const queryString = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${queryString ? `?${queryString}` : ""}`);
  }, [keyword, categoryId, status, sortOrder, page, pageSize]);

  useEffect(() => {
    let active = true;
    if (skipInitialOptionsRequest.current) {
      skipInitialOptionsRequest.current = false;
      return () => { active = false; };
    }
    getAdminQuestionOptions()
      .then((options) => {
        if (active) {
          setCategories(options.categories);
          saveAdminQuestionOptionsCache(options.categories);
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message || "載入技能分類失敗。"); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    let active = true;
    if (skipInitialListRequest.current) {
      skipInitialListRequest.current = false;
      return () => { active = false; };
    }
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        setError("");
        return listAdminQuestions({ keyword: debouncedKeyword, categoryId, status, sortOrder, page, pageSize });
      })
      .then((result) => {
        if (active && result) {
          setData(result);
          saveAdminQuestionListCache(searchKey, result);
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message || "載入題庫失敗。"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [debouncedKeyword, categoryId, status, sortOrder, page, pageSize, reloadKey, searchKey]);

  function resetFilters() {
    setKeyword("");
    setCategoryId("");
    setStatus("");
    setSortOrder("desc");
    setPageSize(PAGE_SIZE);
    setPage(1);
  }

  async function handleDelete(question) {
    if (!window.confirm(`確定要刪除題目「${question.id}」嗎？這會將題目從題庫移除。`)) return;
    try {
      await deleteAdminQuestion(question.id);
      if (data?.items.length === 1 && page > 1) setPage((current) => current - 1);
      else setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.message || "刪除題目失敗。");
    }
  }

  const questions = data?.items ?? [];
  const total = data?.total ?? 0;
  const firstResult = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = Math.min(page * pageSize, total);
  const pageCount = data?.totalPages ?? 1;

  return (
    <AdminLayout activePage="questions" breadcrumb="題庫管理" questionCount={total} admin={admin} onLogout={onLogout}>
      <main className="admin-content question-bank-content">
        <section className="admin-page-heading">
          <div><span className="page-eyebrow">QUESTION LIBRARY</span><h1>題庫管理</h1><p>搜尋題目、瀏覽分類，並整理題庫內容。</p></div>
          <a className="admin-primary-button" href={`/admin-583104/questions/new${window.location.search}`}><AdminIcon name="plus" size={17}/>新增題目</a>
        </section>

        {error && <div className="admin-inline-error" role="alert"><span>{error}</span><button className="admin-secondary-button" type="button" onClick={() => { setError(""); setReloadKey((key) => key + 1); }}>重試</button></div>}
        <section className="admin-panel question-list-panel" aria-labelledby="question-list-heading" aria-busy={loading}>
          <div className="question-list-heading">
            <div><span className="panel-kicker">QUESTION BANK</span><h2 id="question-list-heading">題目列表</h2></div>
            <span className="question-total"><strong>{loading && !data ? "—" : total}</strong> 筆題目</span>
          </div>

          <div className="question-toolbar" role="search">
            <label className="question-search-field">
              <AdminIcon name="search" size={18}/>
              <span className="sr-only">搜尋題目編號或內容</span>
              <input type="search" value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1); }} placeholder="搜尋題目編號或內容" />
            </label>
            <label className="question-filter-select">
              <AdminIcon name="filter" size={17}/>
              <span className="sr-only">依技能分類篩選</span>
              <select value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }}>
                <option value="">所有分類</option>
                {categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label className="question-filter-select status-filter">
              <span className="sr-only">依題目狀態篩選</span>
              <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                <option value="">所有狀態</option><option value="published">已發布</option><option value="draft">草稿</option>
              </select>
            </label>
            <label className="question-filter-select">
              <span className="sr-only">題號排序</span>
              <select value={sortOrder} onChange={(event) => { setSortOrder(event.target.value); setPage(1); }}>
                <option value="desc">題號倒序</option><option value="asc">題號正序</option>
              </select>
            </label>
            <label className="question-filter-select">
              <span className="sr-only">每頁顯示筆數</span>
              <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
                {PAGE_SIZE_OPTIONS.map((size) => <option value={size} key={size}>每頁 {size} 筆</option>)}
              </select>
            </label>
            <button className="filter-reset-button" type="button" onClick={resetFilters} disabled={!hasFilters}>清除條件</button>
          </div>

          <div className="question-table-wrap">
            {loading && !data ? <div className="question-empty-state" role="status">正在載入題庫…</div> : error && !data ? <div className="question-empty-state"><h3>目前無法載入題庫</h3><p>請檢查後端連線後重試。</p></div> : total === 0 ? (
              <div className="question-empty-state">
                <span className="question-empty-icon"><AdminIcon name={hasFilters ? "search" : "book"} size={22}/></span>
                <h3>{hasFilters ? "找不到符合條件的題目" : "題庫目前還沒有題目"}</h3>
                <p>{hasFilters ? "調整搜尋文字或篩選條件，再試一次。" : "建立第一道題目，開始整理技能學習內容。"}</p>
                {hasFilters ? <button className="admin-secondary-button" type="button" onClick={resetFilters}>清除搜尋條件</button> : <a className="admin-primary-button" href={`/admin-583104/questions/new${window.location.search}`}><AdminIcon name="plus" size={16}/>新增題目</a>}
              </div>
            ) : (
              <table className="question-table">
                <thead><tr><th scope="col">題目編號</th><th scope="col">題目內容</th><th scope="col">技能分類</th><th scope="col">狀態</th><th scope="col">更新時間</th><th scope="col"><span className="sr-only">操作</span></th></tr></thead>
                <tbody>
                  {questions.map((question) => (
                    <tr key={question.id}>
                      <td data-label="題目編號"><span className="question-id">{question.id}</span></td>
                      <td data-label="題目內容"><a className="question-prompt-link" href={`/admin-583104/questions/${encodeURIComponent(question.id)}${window.location.search}`}>{question.prompt}</a></td>
                      <td data-label="技能分類"><span className="question-category">{question.category}</span></td>
                      <td data-label="狀態"><Status value={question.status}/></td>
                      <td data-label="更新時間"><span className="question-updated">{formatDate(question.updatedAt)}</span></td>
                      <td data-label="操作"><div className="question-row-actions">
                        <a className="question-action-button" href={`/admin-583104/questions/${encodeURIComponent(question.id)}/edit${window.location.search}`} aria-label={`編輯 ${question.id}`} title="編輯題目"><AdminIcon name="edit" size={16}/></a>
                        <button className="question-action-button is-danger" type="button" onClick={() => handleDelete(question)} aria-label={`刪除 ${question.id}`} title="刪除題目"><AdminIcon name="trash" size={16}/></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {total > 0 && <div className="question-pagination">
            <span className="question-results-range">顯示 {firstResult}–{lastResult} 筆，共 {total} 筆符合條件</span>
            <nav className="pagination-controls" aria-label="題庫分頁">
              <button className="pagination-arrow" type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} aria-label="上一頁"><AdminIcon name="chevron-left" size={16}/></button>
              {getPageItems(page, pageCount).map((pageNumber) => typeof pageNumber === "string" ? <span className="pagination-ellipsis" key={pageNumber} aria-hidden="true">…</span> : <button className={`pagination-number${pageNumber === page ? " is-current" : ""}${pageNumber !== 1 && pageNumber !== pageCount ? " is-near" : ""}`} type="button" key={pageNumber} onClick={() => setPage(pageNumber)} aria-current={pageNumber === page ? "page" : undefined} aria-label={`第 ${pageNumber} 頁`}>{pageNumber}</button>)}
              <button className="pagination-arrow" type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount} aria-label="下一頁"><AdminIcon name="chevron-right" size={16}/></button>
            </nav>
          </div>}
        </section>
      </main>
    </AdminLayout>
  );
}
