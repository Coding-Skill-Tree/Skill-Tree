import { useCallback, useEffect, useRef, useState } from "react";
import { PROFILE_TEXT, ROUTES } from "./data/profileContent.js";
import { ApiRequestError } from "../../../services/api.js";
import { getMe } from "../../../services/memberAuth.js";
import PageStatus from "./components/PageStatus/PageStatus.jsx";
import BasicInfo from "./components/BasicInfo/BasicInfo.jsx";
import Sidebar from "../../shared-components/sidebar/Sidebar.jsx";
import { getCachedMember, setCachedMember } from "../../shared-components/sidebar/memberCache.js";
import PageHeader from "../../shared-components/PageHeader.jsx";
import { useProgress } from "../../skill-map/hooks/useProgress.js";
import { allNodes, getStats } from "../../skill-map/lib/progress.js";
import { AVATARS } from "../onboarding/data/characterOptions.js";
import FloatingNotice from "../forget_pwd/components/FloatingNotice/FloatingNotice.jsx";
import "./ProfilePage.css";

// 依登入狀態決定結果：
// 未登入 → /login；未完成建立角色 → /onboarding；已完成 → 顯示頁面；
// 網路錯誤或 5xx → 顯示「載入失敗」與重試，不導頁。
function resolveSession(user) {
  if (!user.onboardingCompleted) return { redirect: ROUTES.onboarding };
  return { user };
}

function ProfilePage() {
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [user, setUser] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // 等級與經驗值：和 skill-map 頁同一份本機示範進度，正式 XP API 完成後再換成會員端資料
  const { progress } = useProgress();
  const totalStats = getStats(allNodes, progress);
  const [notice, setNotice] = useState(null); // { id, text }，同樣文字再出現時換新 id 重新計時

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef(null);
  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavToggleRef.current?.focus();
  };

  const showNotice = useCallback((text) => setNotice({ id: Date.now(), text }), []);
  const clearNotice = useCallback(() => setNotice(null), []);

  // 載入登入狀態；attempt 改變（按重試）時再請求一次
  useEffect(() => {
    let alive = true;
    getMe()
      .then(resolveSession)
      .catch((error) => (error instanceof ApiRequestError && error.status === 401
        ? { redirect: ROUTES.login }
        : { error: true }))
      .then((outcome) => {
        if (!alive) return;
        if (outcome.redirect) {
          if (outcome.redirect === ROUTES.login) setCachedMember(null);
          window.location.replace(outcome.redirect);
        } else if (outcome.user) {
          setCachedMember(outcome.user);
          setUser(outcome.user);
          setStatus("ready");
        } else {
          setStatus("error");
        }
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  function handleRetry() {
    setStatus("loading");
    setAttempt((n) => n + 1);
  }

  function handleSaved(updated) {
    setCachedMember(updated);
    setUser(updated);
  }

  // 本頁要登入才看得到，不顯示訪客用的預設頭像：先用上一頁記住的資料，沒有就留白
  const sidebarMember = user ?? getCachedMember();
  const avatar = AVATARS.find((a) => a.id === sidebarMember?.avatarId) ?? null;

  return (
    <div className="profile-page">
      <FloatingNotice notice={notice} onDone={clearNotice} />
      <div className="profile-body">
        <Sidebar
          activePage="user"
          stats={totalStats}
          nickname={sidebarMember?.username || "前端學習者"}
          avatar={avatar}
          isMemberLoading={!sidebarMember}
          isMobileNavOpen={isMobileNavOpen}
          onCloseMobileNav={closeMobileNav}
        />

        <main className="profile-main">
        <PageHeader
          title={PROFILE_TEXT.title}
          avatarSrc={avatar?.image ?? null}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          mobileNavToggleRef={mobileNavToggleRef}
        />
        <div className="profile-card">
          {status === "ready" ? (
            <>
              {/* 儲存成功後用 API 回傳的會員資料同步此頁面。 */}
              <BasicInfo user={user} onSaved={handleSaved} onNotice={showNotice} />
            </>
          ) : (
            <PageStatus state={status} onRetry={handleRetry} />
          )}
        </div>

        </main>
      </div>
    </div>
  );
}

export default ProfilePage;
