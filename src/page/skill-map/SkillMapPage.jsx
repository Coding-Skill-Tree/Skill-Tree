import { useRef, useState } from "react";
import PageHeader from "../shared-components/PageHeader.jsx";
import Sidebar from "../shared-components/Sidebar.jsx";
import CatalogSkillMap from "./components/CatalogSkillMap.jsx";
import SkillMapEmptyState from "./components/SkillMapEmptyState.jsx";
import DemoSkillMapPage from "./DemoSkillMapPage.jsx";
import { useSkillCatalog } from "./hooks/useSkillCatalog.js";
import "./style/skill-map.css";

function OfficialSkillMapPage() {
  const {
    catalog,
    skillNodes,
    errorMessage,
    status: catalogStatus,
    retry: retryCatalog,
  } = useSkillCatalog();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef(null);

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavToggleRef.current?.focus();
  };

  return (
    <div className="skill-map-page app-layout">
      <Sidebar
        user={{ name: "前端學習者", avatar: "ST", level: "—", xp: "—" }}
        isMobileNavOpen={isMobileNavOpen}
        onCloseMobileNav={closeMobileNav}
      />
      <main className="main-content" id="main-content">
        <PageHeader
          title="選擇前端學習技能"
          description="從技能分類查看學習節點、位置與先修關係。"
          eyebrow="CHOOSE YOUR SKILL"
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          mobileNavToggleRef={mobileNavToggleRef}
        />
        {catalogStatus === "loading" && (
          <p className="catalog-notice" role="status">
            技能樹地圖載入中…
          </p>
        )}
        {catalogStatus === "error" && (
          <div className="catalog-notice catalog-notice-error" role="alert">
            <span>{errorMessage}</span>
            <button type="button" onClick={retryCatalog}>
              重新載入技能樹
            </button>
          </div>
        )}
        {catalogStatus === "empty" && (
          <SkillMapEmptyState
            categoryCount={catalog.categories.length}
            onRetry={retryCatalog}
          />
        )}
        {catalogStatus === "ready" && (
          <CatalogSkillMap catalog={catalog} nodes={skillNodes} />
        )}
      </main>
    </div>
  );
}

export default function SkillMapPage({ readOnly = false, onShowHistory }) {
  if (readOnly) return <DemoSkillMapPage onShowHistory={onShowHistory} />;
  return <OfficialSkillMapPage />;
}
