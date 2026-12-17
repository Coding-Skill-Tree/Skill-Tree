import { useCallback, useRef, useState } from "react";
import { PROFILE_TEXT } from "./data/profileContent.js";
import BasicInfo from "./components/BasicInfo/BasicInfo.jsx";
import Sidebar from "../../shared-components/sidebar/Sidebar.jsx";
import { useSidebarMember } from "../../shared-components/sidebar/useSidebarMember.js";
import { useMember } from "../../shared-components/memberContext.js";
import PageHeader from "../../shared-components/PageHeader.jsx";
import FloatingNotice from "../../auth/components/FloatingNotice/FloatingNotice.jsx";
import "./ProfilePage.css";

// 登入與建立角色的檢查由 RequireMember 負責（App.jsx 的路由外層），
// 這裡拿到的 user 一定是已登入且完成建立角色的會員。
function ProfilePage() {
  const { updateMember } = useMember();
  // 會員資料、側欄暱稱／頭像與等級經驗值，和學習地圖、儀錶板同一個來源
  const member = useSidebarMember();
  const { user } = member;
  const [notice, setNotice] = useState(null); // { id, text }，同樣文字再出現時換新 id 重新計時

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef(null);
  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavToggleRef.current?.focus();
  };

  const showNotice = useCallback((text) => setNotice({ id: Date.now(), text }), []);
  const clearNotice = useCallback(() => setNotice(null), []);

  return (
    <div className="profile-page">
      <FloatingNotice notice={notice} onDone={clearNotice} />
      <div className="profile-body">
        <Sidebar
          activePage="user"
          {...member}
          isMobileNavOpen={isMobileNavOpen}
          onCloseMobileNav={closeMobileNav}
        />

        <main className="profile-main">
        <PageHeader
          title={PROFILE_TEXT.title}
          avatarSrc={member.avatar?.image ?? null}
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
