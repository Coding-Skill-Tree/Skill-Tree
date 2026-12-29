import { COMING_SOON, ROUTES } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";

function ComingSoon() {
  return (
    <section className="welcome-section" aria-labelledby="coming-soon-title">
      <div className="site-container">
        <div className="coming-soon">
          <p className="section-eyebrow tone-primary">
            <Adaptive text={COMING_SOON.eyebrow} />
          </p>
          <h2 id="coming-soon-title" className="coming-soon-title">
            <Adaptive text={COMING_SOON.title} />
          </h2>
          <p className="coming-soon-description only-desktop">{COMING_SOON.description}</p>
          <a className="btn btn-primary coming-soon-cta" href={ROUTES.register}>
            {COMING_SOON.ctaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

export default ComingSoon;
