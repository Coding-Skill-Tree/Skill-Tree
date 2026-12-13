import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getMe } from "../../services/memberAuth.js";
import { ROUTES } from "../member/profile/data/profileContent.js";
import PageStatus from "../member/profile/components/PageStatus/PageStatus.jsx";
import { MemberContext } from "./memberContext.js";
import { resolveSession, resolveSessionError } from "./memberSession.js";
import { getCachedMember, setCachedMember, setCachedXp } from "./sidebar/memberCache.js";

// 需要登入的頁面外面包這一層：
//   沒登入（401）→ 導到 /login；還沒建立角色 → 導到 /onboarding；
//   網路錯誤或 5xx → 顯示「載入失敗」與重試，不導頁；
//   通過 → 顯示頁面，並用 useMember() 提供會員資料。
// 用 Navigate（replace）導頁，不重新載入；登出仍用整頁重新載入來清掉暫存。
// 上一頁已經確認過登入時（有暫存），先直接顯示頁面，背景再確認一次，換頁就不會閃。
export default function RequireMember({ children }) {
  const cached = getCachedMember();
  const [user, setUser] = useState(cached || null);
  const [status, setStatus] = useState(cached ? "ready" : "loading"); // loading | error | ready
  const [redirect, setRedirect] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // 幾個受保護的路由共用同一個 RequireMember 實例，換頁時要靠網址觸發重新確認，不然登入過期了也不會被導走
  const { pathname } = useLocation();

  useEffect(() => {
    let alive = true;
    getMe()
      .then(resolveSession, resolveSessionError)
      .then((outcome) => {
        if (!alive) return;
        if (outcome.redirect) {
          // 沒登入了：把上一位的暱稱、頭像與經驗值一起清掉
          if (outcome.redirect === ROUTES.login) {
            setCachedMember(null);
            setCachedXp(undefined);
          }
          setRedirect(outcome.redirect);
        } else if (outcome.user) {
          setCachedMember(outcome.user);
          setUser(outcome.user);
          setStatus("ready");
        } else {
          // 背景確認失敗時，已經在顯示頁面就不打斷使用者
          setStatus((current) => (current === "ready" ? current : "error"));
        }
      });
    return () => {
      alive = false;
    };
  }, [attempt, pathname]);

  const updateMember = useCallback((updated) => {
    setCachedMember(updated);
    setUser(updated);
  }, []);
  const value = useMemo(() => ({ user, updateMember }), [user, updateMember]);

  if (redirect) return <Navigate to={redirect} replace />;
  if (status === "ready" && user) {
    return <MemberContext.Provider value={value}>{children}</MemberContext.Provider>;
  }
  return (
    <PageStatus
      state={status === "error" ? "error" : "loading"}
      onRetry={() => {
        setStatus("loading");
        setAttempt((n) => n + 1);
      }}
    />
  );
}
