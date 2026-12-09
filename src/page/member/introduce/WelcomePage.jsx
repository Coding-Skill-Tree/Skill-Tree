import SiteHeader from "./components/SiteHeader.jsx";
import HeroBanner from "./components/HeroBanner.jsx";
import SkillCards from "./components/SkillCards.jsx";
import FeatureSection from "./components/FeatureSection.jsx";
import LevelPreview from "./components/LevelPreview.jsx";
import RewardSection from "./components/RewardSection.jsx";
import ComingSoon from "./components/ComingSoon.jsx";
import SiteFooter from "./components/SiteFooter.jsx";

// 歡迎頁面：頁首、Banner、技能、網站介紹、關卡示意、獎勵機制、敬請期待、頁尾，依序由上到下。
function WelcomePage() {
  return (
    <div className="welcome-page">
      <SiteHeader />
      <main>
        <HeroBanner />
        <SkillCards />
        <FeatureSection />
        <LevelPreview />
        <RewardSection />
        <ComingSoon />
      </main>
      <SiteFooter />
    </div>
  );
}

export default WelcomePage;
