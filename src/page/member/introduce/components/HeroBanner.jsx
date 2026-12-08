import { BANNER, ROUTES } from "../data/welcomeContent.js";
import Adaptive from "./Adaptive.jsx";
import Icon from "./Icons.jsx";
import { HeroMountain } from "./Illustrations.jsx";

function HeroBanner() {
  return (
    <section className="hero-banner" aria-labelledby="hero-title">
      <HeroMountain />
      <div className="site-container">
        <div className="hero-content">
          <p className="hero-eyebrow">{BANNER.eyebrow}</p>
          <h1 id="hero-title" className="hero-title">
            {BANNER.title}
          </h1>
          <p className="hero-description">
            <Adaptive text={BANNER.description} />
          </p>
          <a className="btn btn-primary btn-large hero-cta" href={ROUTES.register}>
            <Icon name="play" />
            {BANNER.ctaLabel}
          </a>
          <ul className="hero-stats">
            {BANNER.stats.map((stat) => (
              <li key={stat.value}>
                <strong className={`tone-${stat.tone}`}>{stat.value}</strong>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default HeroBanner;
