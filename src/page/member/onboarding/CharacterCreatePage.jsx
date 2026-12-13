import { useState } from "react";
import { useNavigate } from "react-router";
import { PAGE_TEXT, ROUTES } from "./data/characterOptions.js";
import { validateNickname } from "./utils/validateNickname.js";
import { ApiRequestError } from "../../../services/api.js";
import { completeOnboarding } from "../../../services/memberAuth.js";
import AuthHeader from "../../auth/components/AuthHeader.jsx";
import NicknameField from "./components/NicknameField/NicknameField.jsx";
import AvatarPicker from "./components/AvatarPicker/AvatarPicker.jsx";
// 整站入口（src/main.jsx）沒有載入共用按鈕與本頁基礎樣式，這裡補上；順序同 onboarding/main.jsx
import "../../../style/button.css";
import "./onboarding-base.css";
import "./CharacterCreatePage.css";

function CharacterCreatePage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState("");
  const [nicknameTouched, setNicknameTouched] = useState(false);
  const [avatarId, setAvatarId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [serverNicknameError, setServerNicknameError] = useState("");

  const nicknameError = serverNicknameError || validateNickname(nickname);
  const visibleError = nicknameTouched ? nicknameError : "";
  const canSubmit = !nicknameError && avatarId !== null && !submitting;

  function updateNickname(value) {
    setNickname(value);
    setServerNicknameError("");
    setSubmitError("");
  }

  function updateAvatar(avatar) {
    setAvatarId(avatar);
    setSubmitError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setSubmitError("");
    setServerNicknameError("");
    try {
      await completeOnboarding({ username: nickname.trim(), avatarId });
      navigate(ROUTES.learn, { replace: true });
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "USERNAME_TAKEN") {
        setServerNicknameError(error.message);
        setNicknameTouched(true);
      } else if (error instanceof ApiRequestError && error.status === 401) {
        window.location.replace(ROUTES.login);
      } else {
        setSubmitError(PAGE_TEXT.submitFailed);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="onboarding-page">
      <AuthHeader showNav={false} homePath={null} />

      <main className="onboarding-main">
        <form className="character-card" onSubmit={handleSubmit} noValidate>
          <div className="character-card-heading">
            <p className="character-card-eyebrow">{PAGE_TEXT.eyebrow}</p>
            <h1 className="character-card-title">{PAGE_TEXT.title}</h1>
            <p className="character-card-description">{PAGE_TEXT.description}</p>
          </div>

          <NicknameField
            value={nickname}
            error={visibleError}
            onChange={updateNickname}
            onBlur={() => setNicknameTouched(true)}
          />

          <AvatarPicker value={avatarId} onChange={updateAvatar} />

          <div className="character-card-actions">
            {!canSubmit && !submitting && (
              <p id="submit-hint" className="character-card-hint">
                {PAGE_TEXT.disabledHint}
              </p>
            )}
            <button
              type="submit"
              className="btn btn-primary btn-large"
              disabled={!canSubmit}
              aria-describedby={!canSubmit && !submitting ? "submit-hint" : undefined}
            >
              {submitting ? PAGE_TEXT.submittingLabel : PAGE_TEXT.submitLabel}
            </button>
          </div>

          {submitError && <p className="character-card-error" role="alert">{submitError}</p>}
        </form>
      </main>
    </div>
  );
}

export default CharacterCreatePage;
