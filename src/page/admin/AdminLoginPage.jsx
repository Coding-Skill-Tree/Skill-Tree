import { useState } from "react";
import { loginAdmin } from "../../services/adminAuth";

export default function AdminLoginPage({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setFieldErrors({});
    try {
      onLogin(await loginAdmin({ username, password }));
    } catch (requestError) {
      const fields = requestError.fields;
      if (fields?.username || fields?.password) {
        setFieldErrors({
          ...(fields.username ? { username: fields.username } : {}),
          ...(fields.password ? { password: fields.password } : {}),
        });
      } else {
        setError(requestError.status === 401
          ? "管理員帳號或密碼錯誤。"
          : requestError.message || "登入失敗，請稍後再試。");
      }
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
        <span className="page-eyebrow">SECURE ADMIN ACCESS</span>
        <h1>管理員登入</h1>
        <p>使用管理員帳號進入題庫管理工作區。</p>
        <form className="admin-auth-form" onSubmit={handleSubmit}>
          <label className="question-form-field" htmlFor="admin-username">
            <span className="question-form-label">管理員帳號</span>
            <input className={`question-form-control${fieldErrors.username ? " is-invalid" : ""}`} id="admin-username" name="username" autoComplete="username" required value={username} onChange={(event) => setUsername(event.target.value)} aria-invalid={Boolean(fieldErrors.username)} aria-describedby={fieldErrors.username ? "admin-username-error" : undefined} />
            {fieldErrors.username && <span className="question-field-error" id="admin-username-error" role="alert">{fieldErrors.username}</span>}
          </label>
          <label className="question-form-field" htmlFor="admin-password">
            <span className="question-form-label">密碼</span>
            <input className={`question-form-control${fieldErrors.password ? " is-invalid" : ""}`} id="admin-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? "admin-password-error" : undefined} />
            {fieldErrors.password && <span className="question-field-error" id="admin-password-error" role="alert">{fieldErrors.password}</span>}
          </label>
          {error && <p className="question-field-error" role="alert">{error}</p>}
          <button className="admin-primary-button" type="submit" disabled={submitting}>
            {submitting ? "登入中…" : "登入管理後台"}
          </button>
        </form>
      </section>
    </main>
  );
}
