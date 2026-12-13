import { BrandLogo } from "../member/introduce/components/Icons.jsx";
import { SITE_NAME, SITE_TAGLINE } from "../member/introduce/data/welcomeContent.js";
import "./Brand.css";

// 品牌區（logo＋名稱＋副標）：介紹頁、登入／註冊頁首、手機版頁首、側邊欄共用。
//   as                    連結用的元件：預設是一般 <a>（給 href），站內換頁傳 router 的 Link（給 to）
//   hideTaglineOnMobile   768px 以下隱藏副標（頁首用；側邊欄不需要）
// 其餘屬性（href、to、onClick、aria-label…）直接交給連結。不需要連結時傳 as="div"。
export default function Brand({ as: LinkTag = "a", className = "", hideTaglineOnMobile = false, ...linkProps }) {
  const classes = ["st-brand", hideTaglineOnMobile && "st-brand--hide-tagline-mobile", className]
    .filter(Boolean)
    .join(" ");

  return (
    <LinkTag className={classes} {...linkProps}>
      <BrandLogo />
      <span className="st-brand-text">
        <span className="st-brand-name">{SITE_NAME}</span>
        <span className="st-brand-tagline">{SITE_TAGLINE}</span>
      </span>
    </LinkTag>
  );
}
