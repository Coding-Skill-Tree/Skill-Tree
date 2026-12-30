import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { getMe } from "../../services/memberAuth.js";
import { ROUTES } from "./memberShellContent.js";
import { resolveSession, resolveSessionError } from "./memberSession.js";
import PageStatus from "./PageStatus/PageStatus.jsx";

// 建立角色頁專用：只有「已登入、還沒建立角色」的人能進來
export default function RequireOnboarding({ children }) {
  const [outcome, setOutcome] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    getMe()
      .then(resolveSession, resolveSessionError)
      .then((result) => {
        if (alive) setOutcome(result);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  // 已建立角色的人不用再進來
  if (outcome?.user) return <Navigate to="/skillmap" replace />;
  // 「需要建立角色」正是可以看這一頁的人
  if (outcome?.redirect === ROUTES.onboarding) return children;
  if (outcome?.redirect) return <Navigate to={outcome.redirect} replace />;

  return (
    <PageStatus
      state={outcome?.error ? "error" : "loading"}
      onRetry={() => {
        setOutcome(null);
        setAttempt((n) => n + 1);
      }}
    />
  );
}
