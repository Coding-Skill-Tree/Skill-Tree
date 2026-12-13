import { useEffect, useRef, useState } from "react";
import LogoutButton from "./LogoutButton.jsx";
import { isMobileNavLayout } from "./sidebar/mobileNav.js";

// 圓形頭像：桌機點擊展開登出按鈕，點外面或按 Esc 收合；
// 手機寬度（有 onOpenMobileNav 時）改為開啟側邊欄，登出在側邊欄最下方。
export default function AvatarMenu({ imageSrc, onAvatarClick, onOpenMobileNav, mobileNavToggleRef }) {
  const [open, setOpen] = useState(false);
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

  function setButtonRef(node) {
    toggleRef.current = node;
    if (mobileNavToggleRef) mobileNavToggleRef.current = node;
  }

  function handleToggle() {
    onAvatarClick?.();
    if (onOpenMobileNav && isMobileNavLayout()) {
      onOpenMobileNav();
      return;
    }
    setOpen((value) => !value);
  }

  return (
    <div className="st-avatar-menu" ref={rootRef}>
      <button
        type="button"
        ref={setButtonRef}
        className="st-avatar-button"
        aria-label="使用者頭像"
        aria-expanded={open}
        aria-controls={onOpenMobileNav ? "dashboard-mobile-nav" : undefined}
        onClick={handleToggle}
      >
        <img src={imageSrc} alt="" className="st-avatar-image" />
      </button>

      {open && (
        <div className="st-avatar-dropdown">
          <LogoutButton />
        </div>
      )}
    </div>
  );
}
