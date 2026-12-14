import SkillMapDemo from "../skill-map/SkillMapPage.jsx";
import "./DemoPage.css";

export default function DemoPage() {
  return (
    <main className="guest-demo-page">
      <SkillMapDemo readOnly />
    </main>
  );
}
