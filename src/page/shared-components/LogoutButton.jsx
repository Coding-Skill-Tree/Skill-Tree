import { useState } from "react";
import { logout } from "../../services/memberAuth.js";
import { PROFILE_TEXT, ROUTES } from "../member/profile/data/profileContent.js";
import "../../style/button.css";

// 登出按鈕：頭像下拉選單與手機側邊欄共用；登出成功後回介紹頁，失敗時在按鈕下方顯示訊息。
export default function LogoutButton({ className = "btn btn-secondary btn-small", children }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    setFailed(false);
    try {
      await logout();
      window.location.assign(ROUTES.introduce);
    } catch {
      setFailed(true);
      setLoggingOut(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={handleLogout} disabled={loggingOut}>
        {loggingOut ? PROFILE_TEXT.loggingOut : (children ?? PROFILE_TEXT.logout)}
      </button>
      {failed && <p role="alert">{PROFILE_TEXT.logoutFailed}</p>}
    </>
  );
}
