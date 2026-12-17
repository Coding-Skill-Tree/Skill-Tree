import { Link } from "react-router-dom";
import avatarIcon from "../../assets/avatar-icon.png";
import Brand from "./Brand.jsx";
import "./PageHeader.css";
import AvatarMenu from "./AvatarMenu.jsx";

// 登入後頁面共用的頁首。avatarSrc 由頁面傳入（通常是 useSidebarMember 的 avatar.image）；
// 沒有圖片（null / undefined）時用預設頭像。
export default function PageHeader({
  title = "選擇前端學習技能",
  description = "",
  eyebrow = "",
  onOpenMobileNav,
  mobileNavToggleRef,
  avatarSrc,
}) {
  return (
    <header className="st-page-header">
      {/* 頁首列：手機寬度會固定在畫面最上方 */}
      <div className="st-header-bar">
        {/* 手機寬度才顯示的品牌區（桌機的品牌在側邊欄） */}
        <Brand as={Link} to="/skillmap" className="st-header-brand" hideTaglineOnMobile />

        {/* 右側：頭像（桌機點擊展開登出選單；手機寬度點頭像開側邊欄） */}
        <div className="st-header-actions">
          <AvatarMenu
            imageSrc={avatarSrc || avatarIcon}
            onOpenMobileNav={onOpenMobileNav}
            mobileNavToggleRef={mobileNavToggleRef}
          />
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
