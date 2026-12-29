import { useEffect, useState } from "react";
import {
  createAdminTeamInvite,
  listAdminTeam,
  listAdminTeamInvites,
  revokeAdminTeamInvite,
  setAdminTeamDisabled,
} from "../../services/adminTeam";
import AdminIcon from "./AdminIcon";
import AdminLayout from "./AdminLayout";
import "./AdminTeamPage.css";

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium" }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function AdminTeamPage({ admin, onLogout }) {
  const [accounts, setAccounts] = useState([]);
  const [invites, setInvites] = useState([]);
  const [email, setEmail] = useState("");
  const [inviteResult, setInviteResult] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [sendingInvite, setSendingInvite] = useState(false);

  async function refreshTeam() {
    const [team, pendingInvites] = await Promise.all([listAdminTeam(), listAdminTeamInvites()]);
    setAccounts(team);
    setInvites(pendingInvites);
  }

  useEffect(() => {
    let active = true;
    Promise.all([listAdminTeam(), listAdminTeamInvites()])
      .then(([team, pendingInvites]) => {
        if (active) {
          setAccounts(team);
          setInvites(pendingInvites);
          setError("");
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message || "無法載入組員清單。"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function toggleDisabled(account) {
    setBusyId(account.id);
    setError("");
    try {
      const updated = await setAdminTeamDisabled(account.id, !account.disabledAt);
      setAccounts((previous) => previous.map((item) => item.id === updated.id ? updated : item));
    } catch (requestError) {
      setError(requestError.message || "無法更新組員狀態。");
    } finally {
      setBusyId("");
    }
  }

  async function copyInviteLink() {
    if (!inviteResult?.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteResult.inviteUrl);
      setNotice("邀請連結已複製，可以傳給組員。");
    } catch {
      const input = document.getElementById("team-invite-link");
      input?.focus();
      input?.select();
      setNotice("已選取邀請連結，請複製後傳給組員。");
    }
  }

  async function createInvite(event) {
    event.preventDefault();
    setSendingInvite(true);
    setError("");
    setNotice("");
    setInviteResult(null);
    try {
      const created = await createAdminTeamInvite({ email: email.trim(), role: "admin" });
      setInviteResult(created);
      setEmail("");
      setNotice(created.emailSent
        ? "邀請信已寄出，也可以複製下方連結提供給組員。"
        : "邀請已建立；郵件服務目前無法寄信，請複製下方連結提供給組員。");
      await refreshTeam();
    } catch (requestError) {
      setError(requestError.message || "建立邀請失敗。");
    } finally {
      setSendingInvite(false);
    }
  }

  async function revokeInvite(invite) {
    setBusyId(invite.id);
    setError("");
    try {
      await revokeAdminTeamInvite(invite.id);
      setInvites((previous) => previous.filter((item) => item.id !== invite.id));
      if (inviteResult?.id === invite.id) setInviteResult(null);
      setNotice(`已撤銷 ${invite.email} 的邀請。`);
    } catch (requestError) {
      setError(requestError.message || "撤銷邀請失敗。");
    } finally {
      setBusyId("");
    }
  }

  return (
    <AdminLayout activePage="team" breadcrumb="組員權限" admin={admin} onLogout={onLogout}>
      <main className="admin-content">
        <section className="admin-page-heading">
          <div>
            <span className="page-eyebrow">ACCESS CONTROL <i>/</i> OWNER</span>
            <h1>組員權限</h1>
            <p>邀請其他管理員加入後台，並管理已加入組員的帳號狀態。</p>
          </div>
          <span className="admin-primary-button team-role-indicator"><AdminIcon name="users" size={17}/>最高管理者</span>
        </section>

        {error && <div className="admin-inline-error" role="alert">{error}</div>}
        {notice && <p className="account-password-success" role="status">{notice}</p>}

        <section className="admin-panel team-invite-panel" aria-labelledby="team-invite-heading">
          <div className="team-section-heading">
            <div><span className="panel-kicker">INVITE TEAM</span><h2 id="team-invite-heading">邀請管理員</h2></div>
          </div>
          <form className="team-invite-form" onSubmit={createInvite}>
            <label className="question-form-field" htmlFor="team-invite-email">
              <span className="question-form-label">管理員 Email</span>
              <input className="question-form-control" id="team-invite-email" type="email" autoComplete="email" required maxLength={100} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teammate@example.com" />
            </label>
            <div className="question-form-field">
              <span className="question-form-label">後台角色</span>
              <div className="team-fixed-role">管理員：管理後台與玩家會員</div>
            </div>
            <button className="admin-primary-button" type="submit" disabled={sendingInvite}><AdminIcon name="plus" size={16}/>{sendingInvite ? "寄送邀請中…" : "寄送邀請"}</button>
          </form>
          {inviteResult && <div className="team-invite-link">
            <label className="question-form-field" htmlFor="team-invite-link">
              <span className="question-form-label">一次性邀請連結</span>
              <span className="team-invite-link-row">
                <input className="question-form-control" id="team-invite-link" readOnly value={inviteResult.inviteUrl} onFocus={(event) => event.target.select()} />
                <button className="admin-secondary-button" type="button" onClick={copyInviteLink}>複製連結</button>
              </span>
            </label>
            <small>連結有效至 {formatDateTime(inviteResult.expiresAt)}，接受後立即失效。</small>
          </div>}
          <div className="team-role-help"><span>邀請信會寄到指定 Email，對方可透過一次性連結設定自己的管理員帳號和密碼。</span><span>若郵件暫時未送達，可複製邀請連結提供給對方。</span></div>
        </section>

        <section className="admin-panel team-panel" aria-busy={loading} aria-label="組員帳號清單">
          <div className="team-section-heading"><div><span className="panel-kicker">ADMIN ACCOUNTS</span><h2>已加入組員</h2></div></div>
          {loading ? <p className="team-empty" role="status">正在載入組員清單…</p> : accounts.length === 0 ? <p className="team-empty">目前沒有其他管理員帳號。</p> : (
            <div className="team-table-wrap">
              <table className="team-table">
                <thead><tr><th scope="col">帳號</th><th scope="col">角色</th><th scope="col">狀態</th><th scope="col">建立日期</th><th scope="col">管理</th></tr></thead>
                <tbody>
                  {accounts.map((account) => {
                    const isOwner = account.role === "owner";
                    const disabled = Boolean(account.disabledAt);
                    return <tr key={account.id}>
                      <td><strong>{account.username}</strong><small>{account.email || `管理員 ID ${account.id}`}</small></td>
                      <td>{isOwner ? "最高管理者" : "管理員"}</td>
                      <td><span className={`team-status${disabled ? " is-disabled" : ""}`}>{disabled ? "已停用" : "使用中"}</span></td>
                      <td>{formatDate(account.createdAt)}</td>
                      <td>{isOwner ? <span className="team-owner-note">目前最高管理者</span> : <button className="admin-secondary-button team-action" type="button" disabled={busyId === account.id} onClick={() => toggleDisabled(account)}>{busyId === account.id ? "更新中…" : disabled ? "恢復權限" : "停用帳號"}</button>}</td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-panel team-panel team-pending-panel" aria-label="待接受邀請">
          <div className="team-section-heading"><div><span className="panel-kicker">PENDING INVITES</span><h2>待接受邀請</h2></div></div>
          {loading ? <p className="team-empty" role="status">正在載入邀請清單…</p> : invites.length === 0 ? <p className="team-empty">目前沒有待接受邀請。</p> : (
            <div className="team-table-wrap">
              <table className="team-table">
                <thead><tr><th scope="col">Email</th><th scope="col">角色</th><th scope="col">到期時間</th><th scope="col">管理</th></tr></thead>
                <tbody>{invites.map((invite) => <tr key={invite.id}>
                  <td><strong>{invite.email}</strong></td><td>管理員</td><td>{formatDateTime(invite.expiresAt)}</td>
                  <td><button className="admin-secondary-button team-action" type="button" disabled={busyId === invite.id} onClick={() => revokeInvite(invite)}>{busyId === invite.id ? "處理中…" : "撤銷邀請"}</button></td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </AdminLayout>
  );
}
