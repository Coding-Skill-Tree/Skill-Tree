import { useEffect, useState } from "react";
import { getCurrentAdmin, logoutAdmin } from "../../services/adminAuth";
import AdminDashboard from "./AdminDashboard";
import AdminLoginPage from "./AdminLoginPage";
import AdminMembersPage from "./AdminMembersPage";
import AdminMemberDetailPage from "./AdminMemberDetailPage";
import AdminQuestionBankPage from "./AdminQuestionBankPage";
import AdminQuestionDetailPage from "./AdminQuestionDetailPage";
import AdminQuestionFormPage from "./AdminQuestionFormPage";
import AdminPlaceholderPage from "./AdminPlaceholderPage";
import AdminTeamPage from "./AdminTeamPage";
import AdminInviteAcceptPage from "./AdminInviteAcceptPage";
import "./Admin.css";

function AdminLoading() {
  return <main className="admin-auth-page"><p role="status">正在確認管理員登入狀態…</p></main>;
}

function AdminConnectionError({ onRetry }) {
  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card">
        <span className="page-eyebrow">SKILL TREE <i>/</i> ADMIN</span>
        <h1>目前無法連線到後端</h1>
        <p>請確認 API 與資料庫已啟動，再重新檢查登入狀態。</p>
        <button className="admin-primary-button" type="button" onClick={onRetry}>重新連線</button>
      </section>
    </main>
  );
}

export default function AdminApp() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/admin-583104";
  const [admin, setAdmin] = useState(null);
  const [sessionState, setSessionState] = useState("loading");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (path === "/admin-583104/invite") return undefined;
    let active = true;
    getCurrentAdmin()
      .then((currentAdmin) => {
        if (!active) return;
        setAdmin(currentAdmin);
        setSessionState("authenticated");
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          setAdmin(null);
          setSessionState("unauthenticated");
        } else {
          setSessionState("unavailable");
        }
      });
    return () => { active = false; };
  }, [path, retryKey]);

  async function handleLogout() {
    try {
      await logoutAdmin();
      setAdmin(null);
      setSessionState("unauthenticated");
    } catch {
      setSessionState("unavailable");
    }
  }

  function handleLogin(currentAdmin) {
    setAdmin(currentAdmin);
    setSessionState("authenticated");
  }

  if (path === "/admin-583104/invite") return <AdminInviteAcceptPage />;
  if (sessionState === "loading") return <AdminLoading />;
  if (sessionState === "unavailable") {
    return <AdminConnectionError onRetry={() => { setSessionState("loading"); setRetryKey((key) => key + 1); }} />;
  }
  if (!admin) return <AdminLoginPage onLogin={handleLogin} />;

  const sharedProps = { admin, onLogout: handleLogout };
  const canManageQuestions = admin.role === "owner" || admin.role === "writer";
  const canManageMembers = admin.role === "owner" || admin.role === "admin";
  if (path.startsWith("/admin-583104/questions") && !canManageQuestions) {
    return <main className="admin-auth-page"><section className="admin-auth-card"><h1>沒有題庫編輯權限</h1><p>只有管理員或作家可以檢視和編輯題庫內容。</p><a className="admin-primary-button" href="/admin-583104">返回後台</a></section></main>;
  }
  if (path.startsWith("/admin-583104/members") && !canManageMembers) {
    return <main className="admin-auth-page"><section className="admin-auth-card"><h1>沒有會員管理權限</h1><p>目前帳號沒有查看或管理玩家會員的權限。</p><a className="admin-primary-button" href="/admin-583104">返回後台</a></section></main>;
  }
  if (path === "/admin-583104/team") {
    if (admin.role !== "owner" && admin.role !== "admin") {
      return <main className="admin-auth-page"><section className="admin-auth-card"><h1>沒有組員管理權限</h1><p>目前帳號沒有邀請組員或管理帳號的權限。</p><a className="admin-primary-button" href="/admin-583104">返回後台</a></section></main>;
    }
    return <AdminTeamPage {...sharedProps} />;
  }
  if (path === "/admin-583104" || path === "/admin-583104/login") return <AdminDashboard {...sharedProps} />;
  if (path === "/admin-583104/members") return <AdminMembersPage {...sharedProps} />;
  if (/^\/admin-583104\/members\/[^/]+$/.test(path)) return <AdminMemberDetailPage {...sharedProps} />;
  if (path === "/admin-583104/questions") return <AdminQuestionBankPage {...sharedProps} />;
  if (path === "/admin-583104/questions/new" || /^\/admin-583104\/questions\/[^/]+\/edit$/.test(path)) {
    return <AdminQuestionFormPage {...sharedProps} />;
  }
  if (/^\/admin-583104\/questions\/[^/]+$/.test(path)) return <AdminQuestionDetailPage {...sharedProps} />;

  return <AdminPlaceholderPage {...sharedProps} path={path} />;
}
