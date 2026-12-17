import { useState } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../../auth/components/AuthLayout.jsx";
import TextField from "../../auth/components/fields/TextField.jsx";
import PasswordField from "../../auth/components/fields/PasswordField.jsx";
import FloatingNotice from "../forget_pwd/components/FloatingNotice/FloatingNotice.jsx";
import { ApiRequestError } from "../../../services/api.js";
import GoogleButton from "../../auth/components/GoogleButton.jsx";
import { googleAuth, registerMember } from "../../../services/memberAuth.js";
import { normalizeEmail, validateEmail } from "../forget_pwd/utils/validators.js";
import { validateConfirm, validatePassword } from "../reset_pwd/utils/validators.js";
import { ROUTES } from "../forget_pwd/data/authContent.js";
import "./RegisterPage.css";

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

  const emailError = serverErrors.email || (touched.email ? validateEmail(email) : "");
  const passwordError = serverErrors.password || (touched.password ? validatePassword(password) : "");
  const confirmError = touched.confirm ? validateConfirm(password, confirmPassword) : "";

  async function handleGoogle(credential) {
    setSubmitting(true);
    setNotice(null);
    try {
      const member = await googleAuth(credential);
      navigate(member.onboardingCompleted ? ROUTES.learn : ROUTES.onboarding, { replace: true });
    } catch (error) {
      const known = error instanceof ApiRequestError && ["ACCOUNT_SUSPENDED", "GOOGLE_ACCOUNT_MISMATCH", "GOOGLE_EMAIL_UNVERIFIED", "INVALID_GOOGLE_CREDENTIAL", "RATE_LIMITED"].includes(error.code);
      setNotice({ id: Date.now(), text: known ? error.message : TEXT.genericError });
    } finally {
      setSubmitting(false);
    }
  }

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
    <AuthLayout page="register" loginPath={ROUTES.login} registerPath={ROUTES.register} LinkComponent={Link}>
      <div className="st-register-page">
        <FloatingNotice notice={notice} onDone={() => setNotice(null)} />
        <main className="st-register-main">
          <form className="st-register-form" onSubmit={handleSubmit} noValidate>
            <fieldset className="st-register-card">
              <legend>註冊</legend>
              <GoogleButton mode="signup" onCredential={handleGoogle} disabled={submitting} fallbackClassName="st-register-button st-register-google" />
              <div className="st-register-divider">或</div>
              <TextField
                id="register-email"
                label="Email"
                type="email"
                value={email}
                placeholder="you@example.com"
                autoComplete="email"
                className="st-register-email"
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
                className="st-register-password"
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
