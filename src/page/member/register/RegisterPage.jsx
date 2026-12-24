import { useState } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../../auth/components/AuthLayout.jsx";
import AuthCard from "../../auth/components/AuthCard/AuthCard.jsx";
import TextField from "../../auth/components/fields/TextField.jsx";
import PasswordField from "../../auth/components/fields/PasswordField.jsx";
import FloatingNotice from "../../auth/components/FloatingNotice/FloatingNotice.jsx";
import { ApiRequestError } from "../../../services/api.js";
import GoogleButton from "../../auth/components/GoogleButton.jsx";
import { registerMember } from "../../../services/memberAuth.js";
import { useGoogleSignIn } from "../../auth/hooks/useGoogleSignIn.js";
import { normalizeEmail, validateConfirm, validateEmail, validatePassword } from "../../auth/utils/validators.js";
import { ROUTES } from "../../auth/data/authRoutes.js";

const TEXT = {
  passwordHint: "8 ~ 25 個英文字母與數字，兩者至少各包含一個",
  submit: "註冊",
  submitting: "建立中…",
  genericError: "系統錯誤，請稍後再試。",
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false, confirm: false });
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);
  const handleGoogle = useGoogleSignIn({ onNotice: setNotice, setSubmitting });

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
      } else if (error instanceof ApiRequestError && error.code === "RATE_LIMITED") {
        setNotice({ id: Date.now(), text: error.message });
      } else {
        setNotice({ id: Date.now(), text: TEXT.genericError });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout page="register">
      <FloatingNotice notice={notice} onDone={() => setNotice(null)} />
      <AuthCard title="冒險者註冊">
        <form className="auth-form" onSubmit={handleSubmit} noValidate aria-labelledby="auth-card-title">
          <GoogleButton mode="signup" onCredential={handleGoogle} disabled={submitting} fallbackClassName="auth-google-fallback" />
          <div className="auth-divider">或</div>
          <TextField
            id="register-email"
            label="Email"
            type="email"
            value={email}
            placeholder="you@example.com"
            autoComplete="email"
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
          <div className="auth-form-actions">
            <button type="submit" className="btn btn-primary btn-large btn-block" disabled={submitting}>
              {submitting ? TEXT.submitting : TEXT.submit}
            </button>
          </div>
          <div className="auth-card-footer">
            <Link to={ROUTES.login}>已有帳號？登入</Link>
          </div>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}
