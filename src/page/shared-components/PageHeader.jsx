import { Link } from "react-router-dom";
import avatarIcon from "../../assets/avatar-icon.png";
import Icon from "./sidebar/Icon.jsx";
import { isMobileNavLayout } from "./sidebar/mobileNav.js";
import "./PageHeader.css";
import { useMemberAvatar } from "./useMemberAvatar.js";
import AvatarMenu from "./AvatarMenu.jsx";

export default function PageHeader({
  title = "選擇前端學習技能",
  description = "",
  eyebrow = "",
  onOpenMobileNav,
  mobileNavToggleRef,
  onNotificationClick,
  onAvatarClick,
  avatarSrc, // 選填：不給就自動抓登入會員的角色圖；給 null 則用預設頭像、不呼叫 API
  showLogout = true, // 訪客頁傳 false，頭像就不會展開登出選單
}) {
  const memberAvatar = useMemberAvatar(avatarSrc === undefined);
  const avatarImage = avatarSrc || memberAvatar || avatarIcon;

  return (
    <header className="st-page-header">
      {/* 頁首列：手機寬度會固定在畫面最上方 */}
      <div className="st-header-bar">
        {/* 手機寬度才顯示的品牌區（桌機的品牌在側邊欄） */}
        <Link to="/skillmap" className="st-header-brand">
          <span className="st-header-brand-name">
            <Icon name="brand" className="st-header-brand-icon" />
            Skill Tree
          </span>
          <span className="st-header-brand-tagline">前端學習與實作平台</span>
        </Link>

        {/* 右側：通知、頭像（手機寬度點頭像開側邊欄） */}
        <div className="st-header-actions">
          {/* 通知鈴鐺 */}
          <button
            type="button"
            className="st-notification-button"
            aria-label="通知"
            onClick={onNotificationClick}
            disabled={!onNotificationClick}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
              <path d="M10 21h4" />
            </svg>

            <span className="st-notification-dot" aria-hidden="true" />
          </button>

          {/* 圓形頭像 */}
          {showLogout ? (
            <AvatarMenu
              imageSrc={avatarImage}
              onAvatarClick={onAvatarClick}
              onOpenMobileNav={onOpenMobileNav}
              mobileNavToggleRef={mobileNavToggleRef}
            />
          ) : (
            <button
              type="button"
              ref={mobileNavToggleRef}
              className="st-avatar-button"
              aria-label="使用者頭像"
              aria-controls={onOpenMobileNav ? "dashboard-mobile-nav" : undefined}
              onClick={() => {
                onAvatarClick?.();
                if (onOpenMobileNav && isMobileNavLayout()) onOpenMobileNav();
              }}
              disabled={!onAvatarClick && !onOpenMobileNav}
            >
              <img src={avatarImage} alt="" className="st-avatar-image" />
            </button>
          )}
        </div>
      </div>

      {/* 標題 */}
      <div className="st-page-heading">
        {eyebrow && <p className="st-page-eyebrow">{eyebrow}</p>}

        <h1>{title}</h1>

        {description && <p className="st-page-description">{description}</p>}
      </div>
    </header>
  );
}
