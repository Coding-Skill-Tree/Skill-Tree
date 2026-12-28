import { useState } from "react";
import { Link, useNavigate } from "react-router";
import AuthLayout from "../../auth/components/AuthLayout.jsx";
import AuthCard from "../../auth/components/AuthCard/AuthCard.jsx";
import FloatingNotice from "../../auth/components/FloatingNotice/FloatingNotice.jsx";
import { ApiRequestError } from "../../../services/api.js";
import GoogleButton from "../../auth/components/GoogleButton.jsx";
import TextField from "../../auth/components/fields/TextField.jsx";
import PasswordField from "../../auth/components/fields/PasswordField.jsx";
import { loginMember } from "../../../services/memberAuth.js";
import { useGoogleSignIn } from "../../auth/hooks/useGoogleSignIn.js";
import { normalizeEmail, validateEmail } from "../../auth/utils/validators.js";
import { ROUTES } from "../../auth/data/authRoutes.js";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);
  const handleGoogle = useGoogleSignIn({ onNotice: setNotice, setSubmitting });

  const shownEmailError = emailError || (touched ? validateEmail(email) : "");
  const passwordError = passwordTouched && !password ? "請輸入密碼" : "";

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
    <AuthLayout page="login">
      <FloatingNotice notice={notice} onDone={() => setNotice(null)} />
      <AuthCard title="冒險者登入">
        <form noValidate onSubmit={handleSubmit} aria-labelledby="auth-card-title">
          {/* fieldset：送出中整張表單一起停用 */}
          <fieldset className="auth-form auth-fieldset" disabled={submitting}>
            <GoogleButton mode="signin" onCredential={handleGoogle} disabled={submitting} fallbackClassName="auth-google-fallback" />
            <div className="auth-divider">或</div>

            <TextField
              id="login-email"
              label="Email"
              type="email"
              value={email}
              placeholder="you@example.com"
              autoComplete="email"
              onChange={(value) => { setEmail(value); setEmailError(""); }}
              onBlur={() => setTouched(true)}
              error={shownEmailError}
            />

            <PasswordField
              id="login-password"
              label="密碼"
              value={password}
              autoComplete="current-password"
              onChange={setPassword}
              onBlur={() => setPasswordTouched(true)}
              error={passwordError}
            />

            <div className="auth-form-actions">
              <button className="btn btn-primary btn-large btn-block" type="submit">
                {submitting ? "登入中…" : "登入"}
              </button>
            </div>
            <div className="auth-card-footer">
              <Link to={ROUTES.forgotPassword}>忘記密碼？</Link>
              <Link to={ROUTES.register}>還沒有帳號？註冊</Link>
            </div>
          </fieldset>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}
