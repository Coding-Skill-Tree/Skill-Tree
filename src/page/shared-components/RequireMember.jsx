import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { invalidateMemberXpRequest } from "../../services/api.js";
import { getMe } from "../../services/memberAuth.js";
import { subscribeToMemberStateUpdated } from "../../services/memberStateEvents.js";
import { invalidateDashboardCache, setDashboardCacheOwner } from "../dashboard/service/dashboardCache.js";
import { ROUTES } from "./memberShellContent.js";
import PageStatus from "./PageStatus/PageStatus.jsx";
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
  const [memberDataRevision, setMemberDataRevision] = useState(0);
  // 幾個受保護的路由共用同一個 RequireMember 實例，換頁時要靠網址觸發重新確認，不然登入過期了也不會被導走
  const { pathname } = useLocation();

  const verification = useRef(0);
  const currentMember = useRef(cached ?? null);
  const beginVerification = useCallback(() => ++verification.current, []);

  const applySession = useCallback((ticket, outcome) => {
    if (ticket !== verification.current) return false;

    if (outcome.redirect) {
      beginVerification();
      currentMember.current = null;
      setDashboardCacheOwner(null);
      setCachedMember(null);
      setCachedXp(undefined);
      invalidateMemberXpRequest();
      setUser(null);
      setRedirect(outcome.redirect);
      return false;
    }

    if (!outcome.user) {
      setStatus((current) => (current === "ready" ? current : "error"));
      return false;
    }

    if (currentMember.current?.userId !== outcome.user.userId) {
      setCachedXp(undefined);
      invalidateMemberXpRequest();
    }
    currentMember.current = outcome.user;
    setDashboardCacheOwner(outcome.user.userId);
    setCachedMember(outcome.user);
    setUser(outcome.user);
    setStatus("ready");
    return true;
  }, [beginVerification]);

  const acceptVerifiedMember = useCallback(
    (ticket, member) => applySession(ticket, resolveSession(member)),
    [applySession],
  );
  const invalidateSession = useCallback(
    (ticket) => applySession(ticket, { redirect: ROUTES.login }),
    [applySession],
  );

  useEffect(() => {
    let alive = true;
    const ticket = beginVerification();
    getMe()
      .then(resolveSession, resolveSessionError)
      .then((outcome) => {
        if (alive) applySession(ticket, outcome);
      });
    return () => {
      alive = false;
    };
  }, [applySession, attempt, beginVerification, pathname]);

  useEffect(() => {
    function refreshMemberData() {
      invalidateMemberXpRequest();
      setMemberDataRevision((revision) => revision + 1);
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") refreshMemberData();
    }

    const unsubscribe = subscribeToMemberStateUpdated(() => {
      invalidateDashboardCache();
      refreshMemberData();
    });
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      unsubscribe();
    };
  }, []);

  const updateMember = useCallback((updated) => {
    if (!updated || currentMember.current?.userId !== updated.userId) return;
    currentMember.current = updated;
    setCachedMember(updated);
    setUser(updated);
  }, []);
  const value = useMemo(
    () => ({ user, updateMember, beginVerification, acceptVerifiedMember, invalidateSession, memberDataRevision }),
    [user, updateMember, beginVerification, acceptVerifiedMember, invalidateSession, memberDataRevision],
  );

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
