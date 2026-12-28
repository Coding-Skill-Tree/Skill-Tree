import Brand from "../../../shared-components/Brand.jsx";
import { COPYRIGHT, ROUTES } from "../data/welcomeContent.js";

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-inner">
        <Brand href={ROUTES.home} className="only-desktop" />
        <p>{COPYRIGHT}</p>
      </div>
    </footer>
  );
}

export default SiteFooter;
