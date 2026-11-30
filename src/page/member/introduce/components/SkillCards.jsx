import { BANNER } from "../data/welcomeContent.js";
import { SkillSelectorPreview } from "./SkillMapPreview.jsx";

// Banner 裡的技能卡：直接用 skill-map 頁的技能選擇卡外觀，純展示，不是按鈕或連結。
function SkillCards() {
  return (
    <div className="skill-cards">
      <h2 className="skill-cards-title">{BANNER.skillsTitle}</h2>
      <SkillSelectorPreview />
    </div>
  );
}

export default SkillCards;
