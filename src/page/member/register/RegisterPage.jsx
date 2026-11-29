import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeClosed } from "iconoir-react";
import AuthLayout from "../../auth/components/AuthLayout.jsx";
import FloatingNotice from "../forget_pwd/components/FloatingNotice/FloatingNotice.jsx";
import { ApiRequestError } from "../../../services/api.js";
import { registerMember } from "../../../services/memberAuth.js";
import { normalizeEmail, validateEmail } from "../forget_pwd/utils/validators.js";
import { validateConfirm, validatePassword } from "../reset_pwd/utils/validators.js";
import { ROUTES } from "../forget_pwd/data/authContent.js";
import "../../auth/RegisterPage.css";

const TEXT = {
  passwordHint: "8 到 25 個英文字母與數字，且至少各包含一個。",
  submit: "註冊",
  submitting: "建立中…",
  genericError: "目前無法建立帳號，請稍後再試。",
};

function Field({ id, label, type = "text", value, onChange, onBlur, error, hint, autoComplete, disabled, placeholder, fieldClass = "" }) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`st-register-field ${fieldClass}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        className="st-register-input"
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {error && <p className="st-register-error" id={`${id}-error`}><span aria-hidden="true">⚠</span><span>{error}</span></p>}
    </div>
  );
}

function PasswordField({ id, label, value, onChange, onBlur, error, showError = true, hint, disabled, fieldClass = "" }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeClosed : Eye;
  const actionText = `${visible ? "隱藏" : "顯示"}${label}`;
  const describedBy = [error && showError && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`st-register-field ${fieldClass}`}>
      <label htmlFor={id}>{label}</label>
      <div className="st-register-password-row">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          className="st-register-input"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
        <button type="button" className="st-register-toggle" aria-controls={id} aria-label={actionText} title={actionText} disabled={disabled} onClick={() => setVisible((v) => !v)}>
          <Icon className="st-register-toggle-icon" aria-hidden="true" focusable="false" />
        </button>
      </div>
      {error && showError && <p className="st-register-error" id={`${id}-error`}><span aria-hidden="true">⚠</span><span>{error}</span></p>}
      {hint && <p className="st-register-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false, confirm: false });
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  const emailError = serverErrors.email || (touched.email ? validateEmail(email) : "");
  const passwordError = serverErrors.password || (touched.password ? validatePassword(password) : "");
  const confirmError = touched.confirm ? validateConfirm(password, confirmPassword) : "";

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched({ email: true, password: true, confirm: true });
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validateConfirm(password, confirmPassword),
    };
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    setServerErrors({});
    setNotice(null);
    try {
      const member = await registerMember({ email: normalizeEmail(email), password });
      navigate(member?.nextStep || ROUTES.onboarding, { replace: true });
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "EMAIL_TAKEN") {
        setServerErrors({ email: error.message });
      } else if (error instanceof ApiRequestError && error.fields) {
        setServerErrors(error.fields);
      } else {
        setNotice({ id: Date.now(), text: TEXT.genericError });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout page="register" loginPath={ROUTES.login} registerPath={ROUTES.register} LinkComponent={Link}>
      <div className="st-register-page">
        <FloatingNotice notice={notice} onDone={() => setNotice(null)} />
        <main className="st-register-main">
          <form className="st-register-form" onSubmit={handleSubmit} noValidate>
            <fieldset className="st-register-card">
              <legend>註冊</legend>
              <Field
                id="register-email"
                label="Email"
                type="email"
                value={email}
                placeholder="you@example.com"
                autoComplete="email"
                fieldClass="st-register-email"
                onChange={(value) => { setEmail(value); setServerErrors((current) => ({ ...current, email: "" })); }}
                onBlur={() => setTouched((current) => ({ ...current, email: true }))}
                error={emailError}
                disabled={submitting}
              />
              <PasswordField
                id="register-password"
                label="密碼"
                value={password}
                hint={TEXT.passwordHint}
                showError={false}
                fieldClass="st-register-password"
                onChange={(value) => { setPassword(value); setServerErrors((current) => ({ ...current, password: "" })); }}
                onBlur={() => setTouched((current) => ({ ...current, password: true }))}
                error={passwordError}
                disabled={submitting}
              />
              <PasswordField
                id="register-confirm-password"
                label="確認密碼"
                value={confirmPassword}
                onChange={setConfirmPassword}
                onBlur={() => setTouched((current) => ({ ...current, confirm: true }))}
                error={confirmError}
                disabled={submitting}
              />
              <button type="submit" className="st-register-button st-register-submit" disabled={submitting}>
                {submitting ? TEXT.submitting : TEXT.submit}
              </button>
              <p className="st-register-login"><Link to={ROUTES.login}>已有帳號？登入</Link></p>
            </fieldset>
          </form>
        </main>
      </div>
    </AuthLayout>
  );
}
