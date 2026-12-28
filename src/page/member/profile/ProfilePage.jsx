import { useCallback, useRef, useState } from "react";
import { PROFILE_TEXT } from "./data/profileContent.js";
import BasicInfo from "./components/BasicInfo/BasicInfo.jsx";
import Sidebar from "../../shared-components/sidebar/Sidebar.jsx";
import { useSidebarMember } from "../../shared-components/sidebar/useSidebarMember.js";
import { useMember } from "../../shared-components/memberContext.js";
import PageHeader from "../../shared-components/PageHeader.jsx";
import FloatingNotice from "../../auth/components/FloatingNotice/FloatingNotice.jsx";
import "./ProfilePage.css";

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
          eyebrow="GUILD CARD"
          avatarSrc={member.avatar?.image ?? null}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          mobileNavToggleRef={mobileNavToggleRef}
        />
        <div className="profile-card">
          {/* 卡片頂端橫幅：頭像與暱稱，和側邊欄同一份會員資料 */}
          <div className="profile-banner">
            {member.avatar && (
              <span className="profile-banner-avatar">
                <img src={member.avatar.image} alt="" width="80" height="80" />
              </span>
            )}
            <p className="profile-banner-name">{member.nickname}</p>
          </div>

          <div className="profile-card-body">
            <BasicInfo user={user} onSaved={updateMember} onNotice={showNotice} />
          </div>
        </div>

        </main>
      </div>
    </div>
  );
}

export default ProfilePage;
