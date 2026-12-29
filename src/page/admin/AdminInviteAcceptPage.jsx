import { useEffect, useState } from "react";
import { acceptAdminInvite, getAdminInvite } from "../../services/adminAuth";

export default function AdminInviteAcceptPage() {
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [invite, setInvite] = useState(null);
  const [state, setState] = useState(token ? "loading" : "error");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState(token ? "" : "邀請連結缺少必要資料。");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!token) return undefined;
    getAdminInvite(token)
      .then((result) => { if (active) { setInvite(result); setState("ready"); } })
      .catch((requestError) => { if (active) { setError(requestError.message || "邀請連結無效或已到期。"); setState("error"); } });
    return () => { active = false; };
  }, [token]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("兩次輸入的密碼不一致。");
      return;
    }
    setSubmitting(true);
    try {
      await acceptAdminInvite({ token, username, password });
      setState("accepted");
    } catch (requestError) {
      setError(requestError.message || "無法建立管理員帳號，請稍後再試。");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card">
        <a className="admin-brand" href="/admin-583104" aria-label="Skill Tree 管理後台">
          <span className="admin-brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span className="admin-brand-copy">Skill Tree<small>ADMIN CONSOLE</small></span>
        </a>
        <span className="page-eyebrow">TEAM INVITATION</span>
        {state === "loading" && <><h1>正在確認邀請</h1><p role="status">請稍候…</p></>}
        {state === "error" && <><h1>邀請無法使用</h1><p>{error}</p><a className="admin-primary-button" href="/admin-583104">前往管理員登入</a></>}
        {state === "accepted" && <><h1>後台帳號已建立</h1><p>登入帳號為 <strong>{username}</strong>，角色是管理員。請使用剛設定的帳號和密碼登入。</p><a className="admin-primary-button" href="/admin-583104">登入管理後台</a></>}
        {state === "ready" && <>
          <h1>接受後台邀請</h1>
          <p>邀請寄至 <strong>{invite.email}</strong><br />角色：管理員</p>
          <form className="admin-auth-form" onSubmit={handleSubmit}>
            <label className="question-form-field" htmlFor="invite-username"><span className="question-form-label">登入帳號</span><input className="question-form-control" id="invite-username" name="username" autoComplete="username" minLength={3} maxLength={32} pattern="[A-Za-z0-9_]+" required value={username} onChange={(event) => setUsername(event.target.value)} /><small>3 到 32 個英文字母、數字或底線。</small></label>
            <label className="question-form-field" htmlFor="invite-password"><span className="question-form-label">設定密碼</span><input className="question-form-control" id="invite-password" name="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} /><small>12 到 72 個字，需含英文字母和數字。</small></label>
            <label className="question-form-field" htmlFor="invite-confirm-password"><span className="question-form-label">再次輸入密碼</span><input className="question-form-control" id="invite-confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
            {error && <p className="question-field-error" role="alert">{error}</p>}
            <button className="admin-primary-button" type="submit" disabled={submitting}>{submitting ? "建立帳號中…" : "建立後台帳號"}</button>
          </form>
        </>}
      </section>
    </main>
  );
}
