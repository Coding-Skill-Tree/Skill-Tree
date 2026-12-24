import { useRef, useState } from "react";
import PageHeader from "../shared-components/PageHeader.jsx";
import Sidebar from "../shared-components/sidebar/Sidebar.jsx";
import { useSidebarMember } from "../shared-components/sidebar/useSidebarMember.js";
import CatalogSkillMap from "./components/Catalog/CatalogSkillMap.jsx";
import SkillMapEmptyState from "./components/SkillMapEmptyState.jsx";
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
  const member = useSidebarMember();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef(null);

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavToggleRef.current?.focus();
  };

  return (
    <div className="skill-map-page app-layout">
      <Sidebar
        activePage="map"
        {...member}
        isMobileNavOpen={isMobileNavOpen}
        onCloseMobileNav={closeMobileNav}
      />
      <main className="main-content" id="main-content">
        <PageHeader
          avatarSrc={member.avatar?.image ?? null}
          title="選擇前端學習技能"
          description="從技能分類查看學習節點、位置與先修關係。"
          eyebrow="CHOOSE YOUR SKILL"
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          mobileNavToggleRef={mobileNavToggleRef}
        />
        <div className="skill-map-content">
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
            <CatalogSkillMap
              key={member.user.userId}
              catalog={catalog}
              nodes={skillNodes}
              memberStats={member.stats}
              onRetryCatalog={retryCatalog}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default function SkillMapPage() {
  return <OfficialSkillMapPage />;
}
