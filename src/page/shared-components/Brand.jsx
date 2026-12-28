import logo from "../../assets/skill-tree-logo.png";
import "./Brand.css";

// 共用品牌區：介紹頁、登入／註冊頁首、手機版頁首、側邊欄共用
//   as                    連結用的元件：預設是一般 <a>（給 href），站內換頁傳 router 的 Link（給 to）
// 其餘屬性（href、to、onClick、aria-label…）直接交給連結。不需要連結時傳 as="div"。
export default function Brand({
  as: LinkTag = "a",
  className = "",
  ...linkProps
}) {
  const classes = ["st-brand", className].filter(Boolean).join(" ");

  return (
    <LinkTag className={classes} {...linkProps}>
      <img src={logo} alt="Skill Tree" className="st-brand-image" />
    </LinkTag>
  );
}
