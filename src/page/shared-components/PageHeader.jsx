import avatarIcon from "../../assets/avatar-icon.png";
import "./PageHeader.css";
import AvatarMenu from "./AvatarMenu.jsx";


export default function PageHeader({
  title,
  description = "",
  eyebrow = "",
  onOpenMobileNav,
  mobileNavToggleRef,
  avatarSrc,
}) {
  return (
    <header className="st-page-header">
      <div className="st-header-bar">
        <div className="st-page-heading">
          <div className="st-page-title">
            <h1>{title}</h1>
            {eyebrow && <span className="st-page-eyebrow" lang="en">{eyebrow}</span>}
          </div>
          {description && <p className="st-page-description">{description}</p>}
        </div>
        <AvatarMenu
          imageSrc={avatarSrc || avatarIcon}
          onOpenMobileNav={onOpenMobileNav}
          mobileNavToggleRef={mobileNavToggleRef}
        />
      </div>
    </header>
  );
}
