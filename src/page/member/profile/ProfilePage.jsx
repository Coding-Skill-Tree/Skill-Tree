import { useCallback, useRef, useState } from "react";
import { PROFILE_TEXT } from "./data/profileContent.js";
import BasicInfo from "./components/BasicInfo/BasicInfo.jsx";
import Sidebar from "../../shared-components/sidebar/Sidebar.jsx";
import { useMemberXp } from "../../shared-components/sidebar/useMemberXp.js";
import { useMember } from "../../shared-components/memberContext.js";
import PageHeader from "../../shared-components/PageHeader.jsx";
import { AVATARS } from "../onboarding/data/characterOptions.js";
import FloatingNotice from "../forget_pwd/components/FloatingNotice/FloatingNotice.jsx";
import "./ProfilePage.css";

// 登入與建立角色的檢查由 RequireMember 負責（App.jsx 的路由外層），
// 這裡拿到的 user 一定是已登入且完成建立角色的會員。
function ProfilePage() {
  const { user, updateMember } = useMember();
  // 等級與經驗值：後端 /api/me/xp，和學習地圖、儀錶板的 sidebar 同一個來源
  const totalStats = useMemberXp();
  const [notice, setNotice] = useState(null); // { id, text }，同樣文字再出現時換新 id 重新計時

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef(null);
  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavToggleRef.current?.focus();
  };

  const showNotice = useCallback((text) => setNotice({ id: Date.now(), text }), []);
  const clearNotice = useCallback(() => setNotice(null), []);

  const avatar = AVATARS.find((a) => a.id === user.avatarId) ?? null;

  return (
    <div className="profile-page">
      <FloatingNotice notice={notice} onDone={clearNotice} />
      <div className="profile-body">
        <Sidebar
          activePage="user"
          showLogout
          stats={totalStats}
          nickname={user.username || "前端學習者"}
          avatar={avatar}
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
          {/* 儲存成功後用 API 回傳的會員資料同步此頁面。 */}
          <BasicInfo user={user} onSaved={updateMember} onNotice={showNotice} />
        </div>

        </main>
      </div>
    </div>
  );
}

export default ProfilePage;
