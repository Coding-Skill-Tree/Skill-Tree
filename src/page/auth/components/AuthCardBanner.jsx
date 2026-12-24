import heroAvatar from "../../member/onboarding/assets/avatars/avatar-01.svg";
import "./AuthCardBanner.css";

// 認證頁卡片頂端的橫幅：森林圖橫條＋像素頭像＋頁面標題（h1）。
// 登入、註冊、忘記密碼、重設密碼共用
//   id      標題的 id，讓表單或卡片用 aria-labelledby 指到它
export default function AuthCardBanner({ title, id }) {
  return (
    <header className="auth-card-banner">
      <span className="auth-card-banner-avatar" aria-hidden="true">
        <img src={heroAvatar} alt="" />
      </span>
      <h1 id={id} className="auth-card-banner-title">
        {title}
      </h1>
    </header>
  );
}
