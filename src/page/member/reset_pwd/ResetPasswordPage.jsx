import { useCallback, useRef, useState } from "react";
import { Link } from "react-router";
import { RESET_TEXT, ROUTES } from "./data/resetContent.js";
import { validateConfirm, validatePassword } from "./utils/validators.js";
import { normalizeEmail, validateEmail } from "../forget_pwd/utils/validators.js";
import { ApiRequestError } from "../../../services/api.js";
import { resetPassword } from "../../../services/memberAuth.js";
import AuthLayout from "../../auth/components/AuthLayout.jsx";
import { Field, PasswordField } from "../../auth/components/AuthFields.jsx";
import FloatingNotice from "../forget_pwd/components/FloatingNotice/FloatingNotice.jsx";
import "../../auth/RegisterPage.css";

function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState({ email: false, code: false, password: false, confirm: false });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [notice, setNotice] = useState(null);
  const codeRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);
  const clearNotice = useCallback(() => setNotice(null), []);

  const normalizedEmail = normalizeEmail(email);
  const emailError = validateEmail(email);
  const localCodeError = touched.code && !/^\d{6}$/u.test(code) ? RESET_TEXT.codeFormat : "";
  const passwordError = validatePassword(password);
  const confirmError = validateConfirm(password, confirm);
  const fieldsDisabled = sending;

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched({ email: true, code: true, password: true, confirm: true });
    if (emailError) return;
    if (!/^\d{6}$/u.test(code)) return codeRef.current?.focus();
    if (passwordError) return passwordRef.current?.focus();
    if (confirmError) return confirmRef.current?.focus();

    setSending(true);
    setCodeError("");
    try {
      await resetPassword(normalizedEmail, code, password);
      setDone(true);
      setNotice({ id: Date.now(), text: RESET_TEXT.successNotice });
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "INVALID_OR_EXPIRED_CODE") {
        setCodeError(RESET_TEXT.invalidCode);
        codeRef.current?.focus();
      } else {
        setNotice({ id: Date.now(), text: RESET_TEXT.genericError });
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthLayout
      page="reset"
      title={done ? RESET_TEXT.successTitle : RESET_TEXT.title}
      loginPath={ROUTES.login}
      registerPath={ROUTES.register}
      LinkComponent={Link}
    >
      <div className="st-register-page">
        <FloatingNotice notice={notice} onDone={clearNotice} />

        <main className="st-register-main">
          <form className="st-register-form" onSubmit={handleSubmit} noValidate>
            <fieldset className="st-register-card" disabled={fieldsDisabled}>
              <legend>{done ? RESET_TEXT.successTitle : RESET_TEXT.title}</legend>
              <p className="st-register-description">
                {done ? RESET_TEXT.successDescription : RESET_TEXT.description}
              </p>

              {done ? (
                <Link className="st-register-button st-register-submit" to={ROUTES.login}>
                  {RESET_TEXT.goLogin}
                </Link>
              ) : (
                <>
                  <Field
                    id="reset-email"
                    label={RESET_TEXT.emailLabel}
                    type="email"
                    value={email}
                    placeholder="you@example.com"
                    autoComplete="email"
                    fieldClass="st-register-password"
                    onChange={(value) => { setEmail(value); setCodeError(""); }}
                    onBlur={() => setTouched((state) => ({ ...state, email: true }))}
                    error={touched.email ? emailError : ""}
                  />
                  <Field
                    id="reset-code"
                    label={RESET_TEXT.codeLabel}
                    value={code}
                    placeholder="000000"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    inputRef={codeRef}
                    fieldClass="st-register-password"
                    onChange={(value) => { setCode(value.replace(/\D/gu, "").slice(0, 6)); setCodeError(""); }}
                    onBlur={() => setTouched((state) => ({ ...state, code: true }))}
                    error={codeError || (touched.code ? localCodeError : "")}
                    hint={RESET_TEXT.codeHint}
                  />
                  <PasswordField
                    id="new-password"
                    label={RESET_TEXT.passwordLabel}
                    value={password}
                    inputRef={passwordRef}
                    fieldClass="st-register-password"
                    onChange={setPassword}
                    onBlur={() => setTouched((state) => ({ ...state, password: true }))}
                    error={touched.password ? passwordError : ""}
                    showError={false}
                    hint={RESET_TEXT.passwordHint}
                  />
                  <PasswordField
                    id="confirm-password"
                    label={RESET_TEXT.confirmLabel}
                    value={confirm}
                    inputRef={confirmRef}
                    onChange={setConfirm}
                    onBlur={() => setTouched((state) => ({ ...state, confirm: true }))}
                    error={touched.confirm ? confirmError : ""}
                  />

                  <button type="submit" className="st-register-button st-register-submit">
                    {sending ? RESET_TEXT.sendingLabel : RESET_TEXT.submitLabel}
                  </button>
                  <p className="st-register-login">
                    <Link to={ROUTES.forgotPassword}>{RESET_TEXT.requestNewCode}</Link>
                  </p>
                </>
              )}
            </fieldset>
          </form>
        </main>
      </div>
    </AuthLayout>
  );
}

export default ResetPasswordPage;
