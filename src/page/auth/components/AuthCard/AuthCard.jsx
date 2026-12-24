import AuthCardBanner from "../AuthCardBanner.jsx";
import "./AuthCard.css";

// 頁面外框：頁首下方置中的一張卡片，頂端是共用橫幅（標題用 h1），說明與內容放在橫幅下方。
function AuthCard({ title, description, children }) {
  return (
    <main className="auth-main">
      <section className="auth-card" aria-labelledby="auth-card-title">
        <AuthCardBanner id="auth-card-title" title={title} />
        <div className="auth-card-body">
          {description && <p className="auth-card-description">{description}</p>}
          {children}
        </div>
      </section>
    </main>
  );
}

export default AuthCard;
