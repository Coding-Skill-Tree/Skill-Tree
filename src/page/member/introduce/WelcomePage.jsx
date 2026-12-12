import { useEffect } from "react";
// 順序：button.css → index.css，再由各元件引入自己的樣式
import "../../../style/button.css";
import "./index.css";
import SiteHeader from "./components/SiteHeader.jsx";
import HeroBanner from "./components/HeroBanner.jsx";
import SkillCards from "./components/SkillCards.jsx";
import FeatureSection from "./components/FeatureSection.jsx";
import LevelPreview from "./components/LevelPreview.jsx";
import RewardSection from "./components/RewardSection.jsx";
import ComingSoon from "./components/ComingSoon.jsx";
import SiteFooter from "./components/SiteFooter.jsx";

const PAGE_TITLE = "Skill Tree｜打怪升級，學會寫程式";
const PAGE_DESCRIPTION = "Skill Tree：用遊戲化的技能樹，一關一關學會多種程式語言。";

// 歡迎頁面：頁首、Banner、技能、網站介紹、關卡示意、獎勵機制、敬請期待、頁尾，依序由上到下。
function WelcomePage() {
  // 和其他頁共用 index.html，進入時換上介紹頁的標題與描述，離開時還原
  useEffect(() => {
    const previousTitle = document.title;
    const meta = document.querySelector('meta[name="description"]');
    const previousDescription = meta?.getAttribute("content");
    document.title = PAGE_TITLE;
    meta?.setAttribute("content", PAGE_DESCRIPTION);
    return () => {
      document.title = previousTitle;
      meta?.setAttribute("content", previousDescription ?? "");
    };
  }, []);

  // 站內換頁過來時會停在上一頁的捲動位置，捲回頂端；網址帶錨點時不處理
  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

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
