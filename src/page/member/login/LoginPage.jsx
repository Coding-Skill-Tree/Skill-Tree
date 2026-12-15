import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Eye, EyeClosed } from "iconoir-react";
import AuthLayout from "../../auth/components/AuthLayout.jsx";
import FloatingNotice from "../forget_pwd/components/FloatingNotice/FloatingNotice.jsx";
import { ApiRequestError } from "../../../services/api.js";
import GoogleButton from "../../auth/components/GoogleButton.jsx";
import { googleAuth, loginMember } from "../../../services/memberAuth.js";
import { normalizeEmail, validateEmail } from "../forget_pwd/utils/validators.js";
import { ROUTES } from "../forget_pwd/data/authContent.js";
import "./LoginPage.css";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  const shownEmailError = emailError || (touched ? validateEmail(email) : "");
  const passwordError = passwordTouched && !password ? "請輸入密碼" : "";
  const toggleText = showPassword ? "隱藏密碼" : "顯示密碼";
  const ToggleIcon = showPassword ? EyeClosed : Eye;

  async function handleGoogle(credential) {
    setSubmitting(true);
    setNotice(null);
    try {
      const member = await googleAuth(credential);
      navigate(member.onboardingCompleted ? ROUTES.learn : ROUTES.onboarding, { replace: true });
    } catch (error) {
      const known = error instanceof ApiRequestError && ["ACCOUNT_SUSPENDED", "GOOGLE_ACCOUNT_MISMATCH", "GOOGLE_EMAIL_UNVERIFIED", "INVALID_GOOGLE_CREDENTIAL", "RATE_LIMITED"].includes(error.code);
      setNotice({ id: Date.now(), text: known ? error.message : "系統錯誤，請稍後再試。" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched(true);
    setPasswordTouched(true);
    setEmailError("");
    if (validateEmail(email)) return;
    if (!password) return;

    setSubmitting(true);
    setNotice(null);
    try {
      const member = await loginMember({ email: normalizeEmail(email), password });
      navigate(member.onboardingCompleted ? ROUTES.learn : ROUTES.onboarding, { replace: true });
    } catch (error) {
      if (error instanceof ApiRequestError && error.fields?.email) {
        setEmailError(error.fields.email);
      } else if (
        error instanceof ApiRequestError &&
        ["TOO_MANY_ATTEMPTS", "RATE_LIMITED", "ACCOUNT_SUSPENDED"].includes(error.code)
      ) {
        setNotice({ id: Date.now(), text: error.message });
      } else if (error instanceof ApiRequestError && error.code === "INVALID_CREDENTIALS") {
        setNotice({ id: Date.now(), text: "Email 或密碼錯誤。" });
      } else {
        setNotice({ id: Date.now(), text: "系統錯誤，請稍後再試。" });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout page="login" loginPath={ROUTES.login} registerPath={ROUTES.register} LinkComponent={Link}>
      <FloatingNotice notice={notice} onDone={() => setNotice(null)} />
      <main className="st-login__main">
        <form className="st-login__form" noValidate onSubmit={handleSubmit} aria-labelledby="login-title">
          <fieldset className="st-login__panel" disabled={submitting}>
            <legend className="st-login__title" id="login-title">登入</legend>
            <p className="st-login__description">登入後繼續建立角色或回到你的學習進度。</p>
            <GoogleButton mode="signin" onCredential={handleGoogle} disabled={submitting} fallbackClassName="st-login__button st-login__google" />
            <div className="st-login__divider">或</div>

            <div className="st-login__field">
              <label className="st-login__label" htmlFor="login-email">Email</label>
              <input
                className="st-login__input"
                id="login-email"
                type="email"
                value={email}
                placeholder="you@example.com"
                autoComplete="email"
                onChange={(event) => { setEmail(event.target.value); setEmailError(""); }}
                onBlur={() => setTouched(true)}
                aria-invalid={shownEmailError ? true : undefined}
                aria-describedby={shownEmailError ? "login-email-error" : undefined}
              />
              {shownEmailError && (
                <p className="st-login__error" id="login-email-error" role="alert">{shownEmailError}</p>
              )}
            </div>

            <div className="st-login__field">
              <label className="st-login__label" htmlFor="login-password">密碼</label>
              <div className="st-login__password">
                <input
                  className="st-login__input"
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  autoComplete="current-password"
                  onChange={(event) => setPassword(event.target.value)}
                  onBlur={() => setPasswordTouched(true)}
                  aria-invalid={passwordError ? true : undefined}
                  aria-describedby={passwordError ? "login-password-error" : undefined}
                />
                <button
                  className="st-login__button st-login__toggle"
                  type="button"
                  aria-controls="login-password"
                  aria-label={toggleText}
                  title={toggleText}
                  onClick={() => setShowPassword((previous) => !previous)}
                >
                  <ToggleIcon className="st-login__toggle-icon" aria-hidden="true" focusable="false" />
                </button>
              </div>
              {passwordError && (
                <p className="st-login__error" id="login-password-error" role="alert">{passwordError}</p>
              )}
            </div>

            <button className="st-login__button st-login__submit" type="submit">
              {submitting ? "登入中…" : "登入"}
            </button>
            <div className="st-login__links">
              <Link to={ROUTES.forgotPassword}>忘記密碼？</Link>
              <Link to={ROUTES.register}>還沒有帳號？註冊</Link>
            </div>
          </fieldset>
        </form>
      </main>
    </AuthLayout>
  );
}
