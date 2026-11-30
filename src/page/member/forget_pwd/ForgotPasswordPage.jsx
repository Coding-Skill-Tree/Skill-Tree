import { useCallback, useRef, useState } from "react";
import { Link } from "react-router";
import { FORGOT_TEXT, ROUTES } from "./data/authContent.js";
import { normalizeEmail, validateEmail } from "./utils/validators.js";
import { ApiRequestError } from "../../../services/api.js";
import { requestPasswordReset } from "../../../services/memberAuth.js";
import AuthLayout from "../../auth/components/AuthLayout.jsx";
import Modal from "./components/Modal/Modal.jsx";
import FloatingNotice from "./components/FloatingNotice/FloatingNotice.jsx";
// 樣式沿用註冊頁的設計稿；Modal 裡的按鈕用共用的 button.css
import "../../../style/button.css";
import "../../auth/RegisterPage.css";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState(null); // { code, message }
  const [sending, setSending] = useState(false);
  const [sentOpen, setSentOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const inputRef = useRef(null);
  const submitRef = useRef(null);
  const clearNotice = useCallback(() => setNotice(null), []);

  const emailError = validateEmail(email);
  const visibleError = serverError?.message || (touched ? emailError : "");
  function handleEmailChange(value) {
    setEmail(value);
    setServerError(null); // 改了 Email 就清掉上一次的查詢結果
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched(true);
    if (emailError) {
      inputRef.current?.focus();
      return;
    }

    setSending(true);
    setServerError(null);
    try {
      await requestPasswordReset(normalizeEmail(email));
      setSentOpen(true);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status < 500) {
        setServerError({ message: error.message });
        inputRef.current?.focus();
      } else {
        setNotice({ id: Date.now(), text: FORGOT_TEXT.genericError });
      }
    } finally {
      setSending(false);
    }
  }

  // Modal 的 returnFocusRef 會在關閉時把焦點放回送出按鈕；Email 保留。
  function closeSentDialog() {
    setSentOpen(false);
  }

  const resetHref = "/reset-password";

  return (
    <AuthLayout page="forgot" title={FORGOT_TEXT.title} loginPath={ROUTES.login} registerPath={ROUTES.register} LinkComponent={Link}>
      <div className="st-register-page">
        <FloatingNotice notice={notice} onDone={clearNotice} />

        <main className="st-register-main">
          <form className="st-register-form" onSubmit={handleSubmit} noValidate>
            <fieldset className="st-register-card" disabled={sending}>
              <legend>{FORGOT_TEXT.title}</legend>
              <p className="st-register-description">{FORGOT_TEXT.description}</p>

              <div className="st-register-field st-register-email">
                <label htmlFor="email">{FORGOT_TEXT.emailLabel}</label>
                <input
                  id="email"
                  ref={inputRef}
                  type="email"
                  className="st-register-input"
                  value={email}
                  placeholder={FORGOT_TEXT.emailPlaceholder}
                  autoComplete="email"
                  onChange={(event) => handleEmailChange(event.target.value)}
                  onBlur={() => setTouched(true)}
                  aria-invalid={Boolean(visibleError)}
                  aria-describedby={visibleError ? "email-error" : undefined}
                />
                {visibleError && (
                  <p className="st-register-error" id="email-error">
                    <span aria-hidden="true">⚠</span>
                    <span>{visibleError}</span>
                  </p>
                )}
              </div>

              <button ref={submitRef} type="submit" className="st-register-button st-register-submit">
                {sending ? FORGOT_TEXT.sendingLabel : FORGOT_TEXT.submitLabel}
              </button>
              <p className="st-register-login">
                <Link to={ROUTES.login}>{FORGOT_TEXT.backToLogin}</Link>
              </p>
            </fieldset>
          </form>
        </main>
      </div>

      <Modal open={sentOpen} labelId="sent-message" onClose={closeSentDialog} returnFocusRef={submitRef}>
        <div className="modal-body">
          <p id="sent-message" className="modal-message">
            <span aria-hidden="true">✉ </span>
            {FORGOT_TEXT.sentMessage}
          </p>
          <div className="modal-actions">
            <a className="btn btn-primary" href={resetHref} autoFocus>
              {FORGOT_TEXT.sentConfirm}
            </a>
          </div>
        </div>
      </Modal>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
