import { useEffect, useRef, useState } from "react";
import PageHeader from "../shared-components/PageHeader.jsx";
import Sidebar from "../shared-components/sidebar/Sidebar.jsx";
import { useSidebarMember } from "../shared-components/sidebar/useSidebarMember.js";
import ProfileInfo from "./components/ProfileInfo/ProfileInfo.jsx";
import XpOverview from "./components/XpOverview/XpOverview.jsx";
import LevelOverview from "./components/LevelOverview/LevelOverview.jsx";
import SkillProgress from "./components/SkillProgress/SkillProgress.jsx";
import RecentActivity from "./components/RecentActivity/RecentActivity.jsx";
import AchievementList from "./components/AchievementList/AchievementList.jsx";
import { subscribeToMemberStateUpdated } from "../../services/memberStateEvents.js";
import "./Dashboard.css";

export default function Dashboard() {
  const member = useSidebarMember();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [memberStateRevision, setMemberStateRevision] = useState(0);
  const mobileNavToggleRef = useRef(null);
  useEffect(() => subscribeToMemberStateUpdated(() => {
    setMemberStateRevision((revision) => revision + 1);
  }), []);
  const openMobileNav = () => setIsMobileNavOpen(true);
  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    window.setTimeout(() => mobileNavToggleRef.current?.focus(), 0);
  };

  return (
    <div className="dashboard">
      <Sidebar
        activePage="dashboard"
        {...member}
        showLogout
        isMobileNavOpen={isMobileNavOpen}
        onCloseMobileNav={closeMobileNav}
      />
      <div className="dashboard-layout">
        <div className="dashboard-page-header">
          <PageHeader
            title="學習儀錶板"
            avatarSrc={member.avatar?.image ?? null}
            onOpenMobileNav={openMobileNav}
            mobileNavToggleRef={mobileNavToggleRef}
          />
        </div>
        <main className="dashboard-main">
          <section className="dashboard-profile" aria-label="個人資訊">
            <ProfileInfo member={member.user} avatar={member.avatar} />
          </section>
          <section className="dashboard-xp" aria-label="經驗值">
            <XpOverview key={memberStateRevision} />
          </section>
          <section className="dashboard-level" aria-label="等級進度">
            <LevelOverview key={memberStateRevision} />
          </section>
          <section
            className="dashboard-skill-progress"
            aria-label="技能學習進度"
          >
            <SkillProgress key={memberStateRevision} />
          </section>
          <section
            className="dashboard-recent-activity"
            aria-label="近期學習紀錄"
          >
            <RecentActivity key={memberStateRevision} />
          </section>
          <section
            className="dashboard-achievement-list"
            aria-label="已取得成就"
          >
            <AchievementList key={memberStateRevision} />
          </section>
        </main>
      </div>
    </div>
  );
}
