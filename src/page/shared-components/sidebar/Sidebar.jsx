import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Brand from "../Brand.jsx";
import Icon from "./Icon.jsx";
import LogoutButton from "../LogoutButton.jsx";
import { getLoginQuote } from "../../../services/loginQuote.js";
import { NAV_ITEMS } from "./navItems.js";
import "./style.css";

// 等級顯示成兩位數（LV 02）；沒有資料時的占位「—」原樣顯示
function formatLevel(level) {
  return typeof level === "number" ? String(level).padStart(2, "0") : level;
}

// activePage：目前頁面的導覽 key（map / dashboard / user）
// avatar：角色資料 { image, name }，沒有時顯示 ST 字樣的預設圓
export default function Sidebar({
  activePage = "map",
  stats,
  nickname,
  avatar = null,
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
        <blockquote className="daily-quote">
          <p>{quote}</p>
        </blockquote>
        <section className="user-profile">
          <div className="user-profile-head">
            <div className="user-profile-avatar">
              {avatar ? <img src={avatar.image} alt="" /> : "ST"}
            </div>
            <div className="user-profile-name">
              <h2>{nickname}</h2>
              {stats && <p className="user-profile-level">LV {formatLevel(stats.level)}</p>}
            </div>
          </div>
          {stats && (
            <div className="user-profile-exp">
              <p className="user-profile-exp-row">
                <span>EXP</span>
                <span className="user-profile-xp">累積經驗值：{stats.xp.toLocaleString()} EXP</span>
              </p>
              <div
                className="user-profile-exp-bar"
                role="progressbar"
                aria-label="目前等級進度"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={stats.percent}
              >
                <span style={{ width: `${stats.percent}%` }} />
              </div>
            </div>
          )}
        </section>
        <div className="sidebar-logout">
          <LogoutButton className="btn btn-ghost btn-block">
            <Icon name="logout" className="ui-icon sidebar-logout-icon" />
            登出
          </LogoutButton>
        </div>
      </aside>
    </>
  );
}
