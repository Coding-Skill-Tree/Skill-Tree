import { useEffect, useRef, useState } from "react";
import { EditPencil, UserBadgeCheck } from "iconoir-react";
import { PROFILE_TEXT } from "../../data/profileContent.js";
import { ROUTES } from "../../../../shared-components/memberShellContent.js";
import { formatJoinDate } from "../../utils/formatJoinDate.js";
import { ApiRequestError } from "../../../../../services/api.js";
import { updateMe } from "../../../../../services/memberAuth.js";
import { AVATARS } from "../../../onboarding/data/characterOptions.js";
import { validateNickname } from "../../../onboarding/utils/validateNickname.js";
import AvatarPicker from "../../../onboarding/components/AvatarPicker/AvatarPicker.jsx";
import NicknameField from "../../../onboarding/components/NicknameField/NicknameField.jsx";
import "./BasicInfo.css";


function BasicInfo({ user, onSaved, onNotice }) {
  const { labels } = PROFILE_TEXT;
  const avatar = AVATARS.find((a) => a.id === user.avatarId);

  const [editing, setEditing] = useState(false);
  const [nickname, setNickname] = useState("");
  const [avatarId, setAvatarId] = useState(null);
  const [nicknameError, setNicknameError] = useState("");
  const [saving, setSaving] = useState(false);

  const editButtonRef = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (editing) document.getElementById("nickname")?.focus();
    else editButtonRef.current?.focus();
  }, [editing]);

  function startEditing() {
    setNickname(user.username);
    setAvatarId(user.avatarId);
    setNicknameError("");
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false); 
  }

  function handleNicknameChange(value) {
    setNickname(value);
    setNicknameError(""); 
  }

  function showNicknameError(message) {
    setNicknameError(message);
    onNotice(message);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const ruleError = validateNickname(nickname);
    if (ruleError) {
      setNicknameError(ruleError);
      document.getElementById("nickname")?.focus();
      return;
    }

    const trimmed = nickname.trim();
    if (trimmed === user.username && avatarId === user.avatarId) {
      setEditing(false); 
      return;
    }

    setSaving(true);
    try {
      const updatedUser = await updateMe({ username: trimmed, avatarId });
      onSaved(updatedUser);
      setEditing(false);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        window.location.replace(ROUTES.login);
      } else if (error instanceof ApiRequestError && error.code === "USERNAME_TAKEN") {
        showNicknameError(error.message || PROFILE_TEXT.usernameTaken);
      } else if (error instanceof ApiRequestError && error.fields?.username) {
        showNicknameError(error.fields.username);
      } else {
        onNotice(PROFILE_TEXT.saveFailed);
      }
    } finally {
      setSaving(false);
    }
  }

  const readOnlyItems = (
    <>
      <div className="basic-info-item">
        <dt className="basic-info-label">{labels.email}</dt>
        <dd className="basic-info-value basic-info-email">{user.email}</dd>
      </div>
      <div className="basic-info-item">
        <dt className="basic-info-label">{labels.joinDate}</dt>
        <dd className="basic-info-value">
          <time dateTime={user.createdAt}>{formatJoinDate(user.createdAt)}</time>
        </dd>
      </div>
    </>
  );

  return (
    <section className="profile-section" aria-labelledby="basic-info-title">
      <div className="basic-info-heading">
        <h2 id="basic-info-title" className="profile-section-title">
          <UserBadgeCheck className="basic-info-title-icon" aria-hidden="true" />
          {PROFILE_TEXT.basicInfoTitle}
        </h2>
        {!editing && (
          <button
            ref={editButtonRef}
            type="button"
            className="btn btn-secondary btn-small basic-info-edit"
            onClick={startEditing}
            aria-label={PROFILE_TEXT.editLabel}
          >
            <EditPencil className="basic-info-edit-icon" aria-hidden="true" />
            {PROFILE_TEXT.edit}
          </button>
        )}
      </div>

      {editing ? (
        <form className="basic-info basic-info-form" onSubmit={handleSubmit} noValidate>
          <AvatarPicker value={avatarId} onChange={setAvatarId} />
          <NicknameField value={nickname} error={nicknameError} onChange={handleNicknameChange} />
          <dl className="basic-info-readonly">{readOnlyItems}</dl>
          <div className="basic-info-actions">
            <button type="button" className="btn btn-ghost" onClick={cancelEditing} disabled={saving}>
              {PROFILE_TEXT.cancel}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? PROFILE_TEXT.saving : PROFILE_TEXT.save}
            </button>
          </div>
        </form>
      ) : (
        <dl className="basic-info">
          <div className="basic-info-item">
            <dt className="basic-info-label">{labels.avatar}</dt>
            <dd className="basic-info-value">{avatar ? avatar.name : user.avatarId}</dd>
          </div>
          <div className="basic-info-item">
            <dt className="basic-info-label">{labels.username}</dt>
            <dd className="basic-info-value">{user.username}</dd>
          </div>
          {readOnlyItems}
        </dl>
      )}
    </section>
  );
}

export default BasicInfo;
