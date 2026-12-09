import { NAV_LINKS, ROUTES, SITE_NAME, SITE_TAGLINE } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";
import { BrandLogo } from "./Icons.jsx";

function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-container site-header-inner">
        <a className="site-brand" href={ROUTES.home}>
          <BrandLogo />
          <span className="site-brand-text">
            <span className="site-brand-name">{SITE_NAME}</span>
            <span className="site-brand-tagline">{SITE_TAGLINE}</span>
          </span>
        </a>
        <nav className="site-anchor-nav" aria-label="頁面區塊">
          {NAV_LINKS.map((link) => (
            <a key={link.id} href={`#${link.id}`}>
              {link.label}
            </a>
          ))}
        </nav>
        <nav className="site-header-nav" aria-label="會員">
          <a className="btn btn-secondary btn-small" href={ROUTES.login}>
            登入
          </a>
          <a className="btn btn-primary btn-small" href={ROUTES.register}>
            <Adaptive text={{ mobile: "註冊", desktop: "免費註冊" }} />
          </a>
        </nav>
      </div>
    </header>
  );
}

export default SiteHeader;
