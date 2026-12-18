import { useCallback, useEffect, useRef, useState } from "react";
import { ApiRequestError } from "../../services/api.js";
import { getMe } from "../../services/memberAuth.js";
import { useMember } from "../shared-components/memberContext.js";
import PageHeader from "../shared-components/PageHeader.jsx";
import Sidebar from "../shared-components/sidebar/Sidebar.jsx";
import { useSidebarMember } from "../shared-components/sidebar/useSidebarMember.js";
import XpOverview from "./components/XpOverview/XpOverview.jsx";
import LevelOverview from "./components/LevelOverview/LevelOverview.jsx";
import SkillProgress from "./components/SkillProgress/SkillProgress.jsx";
import RecentActivity from "./components/RecentActivity/RecentActivity.jsx";
import AchievementList from "./components/AchievementList/AchievementList.jsx";
import { observeDashboardSession } from "./service/observeDashboardSession.js";
import { subscribeToMemberStateUpdated } from "../../services/memberStateEvents.js";
import "./Dashboard.css";

export default function Dashboard() {
  const { user, beginVerification, acceptVerifiedMember, invalidateSession } =
    useMember();
  const [session, setSession] = useState({ status: "checking" });
  const [attempt, setAttempt] = useState(0);
  const handleUnauthorized = useCallback(() => {
    invalidateSession(session.ticket);
  }, [invalidateSession, session.ticket]);

  useEffect(() => {
    let ticket;
    return observeDashboardSession({
      document,
      window,
      getMe: () => {
        ticket = beginVerification();
        return getMe();
      },
      onPending: () => {
        beginVerification();
        setSession({ status: "checking" });
      },
      onMember: (member) => {
        if (acceptVerifiedMember(ticket, member)) {
          setSession({ status: "ready", memberId: member.userId, ticket });
        }
      },
      onError: (error) => {
        if (error instanceof ApiRequestError && error.status === 401) {
          invalidateSession(ticket);
        } else {
          setSession({ status: "error" });
        }
      },
    });
  }, [acceptVerifiedMember, attempt, beginVerification, invalidateSession]);

  // if (
  //   session.status === "checking" ||
  //   (session.status === "ready" && user.userId !== session.memberId)
  // ) {
  //   return (
  //     <div className="dashboard">
  //       <p role="status">正在確認會員登入狀態…</p>
  //     </div>
  //   );
  // }

  if (session.status === "error") {
    return (
      <div role="alert">
        <p>無法確認會員登入狀態，請稍後重試。</p>
        <button
          type="button"
          onClick={() => {
            setSession({ status: "checking" });
            setAttempt((previous) => previous + 1);
          }}
        >
          重新載入
        </button>
      </div>
    );
  }

  return (
    <MemberDashboard
      key={session.memberId}
      onUnauthorized={handleUnauthorized}
    />
  );
}

function MemberDashboard({ onUnauthorized }) {
  const member = useSidebarMember();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [memberStateRevision, setMemberStateRevision] = useState(0);
  const mobileNavToggleRef = useRef(null);
  useEffect(
    () =>
      subscribeToMemberStateUpdated(() => {
        setMemberStateRevision((revision) => revision + 1);
        setLoading(false);
      }),
    [],
  );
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
          <section className="dashboard-xp" aria-label="經驗值">
            <XpOverview
              key={memberStateRevision}
              onUnauthorized={onUnauthorized}
            />
          </section>

          <section className="dashboard-level" aria-label="等級進度">
            <LevelOverview
              key={memberStateRevision}
              onUnauthorized={onUnauthorized}
            />
          </section>
          <section
            className="dashboard-skill-progress"
            aria-label="技能學習進度"
          >
            <SkillProgress
              key={memberStateRevision}
              onUnauthorized={onUnauthorized}
            />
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
            <AchievementList
              key={memberStateRevision}
              onUnauthorized={onUnauthorized}
            />
          </section>
        </main>
      </div>
    </div>
  );
}
