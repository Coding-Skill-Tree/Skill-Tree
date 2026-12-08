import { COPYRIGHT, SITE_NAME } from "../data/welcomeContent.js";
import { BrandLogo } from "./Icons.jsx";

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-inner">
        <span className="site-footer-brand only-desktop">
          <BrandLogo />
          {SITE_NAME}
        </span>
        <p>{COPYRIGHT}</p>
      </div>
    </footer>
  );
}

export default SiteFooter;
