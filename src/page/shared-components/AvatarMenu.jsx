import { useEffect, useRef, useState } from "react";
import { logout } from "../../services/memberAuth.js";
import { PROFILE_TEXT, ROUTES } from "../member/profile/data/profileContent.js";
import "../../style/button.css";

// 圓形頭像：點擊展開登出按鈕，點外面或按 Esc 收合；登出成功後回介紹頁。
export default function AvatarMenu({ imageSrc, onAvatarClick }) {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [failed, setFailed] = useState(false);
  const rootRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!rootRef.current.contains(event.target)) setOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current.focus();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggle() {
    setOpen((value) => !value);
    setFailed(false);
    onAvatarClick?.();
  }

  async function handleLogout() {
    setLoggingOut(true);
    setFailed(false);
    try {
      await logout();
      window.location.assign(ROUTES.introduce);
    } catch {
      setFailed(true);
      setLoggingOut(false);
    }
  }

  return (
    <div className="st-avatar-menu" ref={rootRef}>
      <button
        type="button"
        ref={toggleRef}
        className="st-avatar-button"
        aria-label="使用者頭像"
        aria-expanded={open}
        onClick={handleToggle}
      >
        <img src={imageSrc} alt="" className="st-avatar-image" />
      </button>

      {open && (
        <div className="st-avatar-dropdown">
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? PROFILE_TEXT.loggingOut : PROFILE_TEXT.logout}
          </button>
          {failed && <p role="alert">{PROFILE_TEXT.logoutFailed}</p>}
        </div>
      )}
    </div>
  );
}
