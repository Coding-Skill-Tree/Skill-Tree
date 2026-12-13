import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Brand from "../Brand.jsx";
import Icon from "./Icon.jsx";
import LogoutButton from "../LogoutButton.jsx";
import { getLoginQuote } from "../../../services/loginQuote.js";
import { NAV_ITEMS } from "./navItems.js";
import "./style.css";

// activePage：目前頁面的導覽 key（map / dashboard / user）
// avatar：角色資料 { image, name }，沒有時顯示 ST 字樣的預設圓圈
// isMemberLoading：還不知道是誰時留白，不顯示預設頭像與暱稱
// showLogout：已登入頁面傳 true，手機抽屜最下方才會出現登出按鈕（桌機的登出在頭像選單）
// isMobileNavOpen / onCloseMobileNav：窄螢幕抽屜的開關狀態由頁面持有
export default function Sidebar({
  activePage = "map",
  stats,
  nickname = "前端學習者",
  avatar = null,
  isMemberLoading = false,
  showLogout = false,
  isMobileNavOpen = false,
  onCloseMobileNav = () => {},
}) {
  const closeButtonRef = useRef(null);
  // 每次登入換一句，同一次登入期間維持不變
  const [quote] = useState(getLoginQuote);

  // 只在抽屜打開的那一刻移動焦點，避免頁面重新 render 時把焦點拉回來
  useEffect(() => {
    if (!isMobileNavOpen) return undefined;
    const timer = window.setTimeout(() => closeButtonRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [isMobileNavOpen]);

  useEffect(() => {
    if (!isMobileNavOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onCloseMobileNav();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileNavOpen, onCloseMobileNav]);

  return (
    <>
      {isMobileNavOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="關閉主要導覽"
          onClick={onCloseMobileNav}
        />
      )}
      <aside
        id="dashboard-mobile-nav"
        className={`sidebar${isMobileNavOpen ? " is-mobile-open" : ""}`}
        aria-label="側邊欄"
      >
        <button
          type="button"
          ref={closeButtonRef}
          className="sidebar-close"
          aria-label="關閉主要導覽"
          onClick={onCloseMobileNav}
        >
          <Icon name="close" />
        </button>
        <header className="brand">
          {/* aria-label：窄版只剩 logo 時，連結仍有名稱 */}
          <Brand as={Link} to="/skillmap" onClick={onCloseMobileNav} aria-label="Skill Tree 前端學習與實作平台" />
        </header>
        <nav className="sidebar-nav" aria-label="主導覽">
          <ul>
            {NAV_ITEMS.map(({ key, label, href }) => (
              <li key={key}>
                <Link
                  to={href}
                  aria-current={key === activePage ? "page" : undefined}
                  onClick={onCloseMobileNav}
                >
                  <Icon name={key} />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <section className="user-profile">
          <div className="user-profile-avatar">
            {avatar ? <img src={avatar.image} alt="" /> : !isMemberLoading && "ST"}
          </div>
          {/* 載入中用不換行空白佔住高度，資料回來時版面不跳動 */}
          <h2>{isMemberLoading ? " " : nickname}</h2>
          {stats && (
            <>
              <p>Lv. {stats.level}</p>
              <p>累積經驗值：{stats.xp.toLocaleString()} XP</p>
            </>
          )}
        </section>
        <blockquote className="daily-quote">
          <p>{quote}</p>
        </blockquote>
        {showLogout && (
          <div className="sidebar-logout">
            <LogoutButton className="btn btn-ghost btn-block">
              <Icon name="logout" className="ui-icon sidebar-logout-icon" />
              登出
            </LogoutButton>
          </div>
        )}
      </aside>
    </>
  );
}
