import { Check, Compass, Flash, Lock, Medal, Play, TriangleFlag } from "iconoir-react";

// 介紹頁用的線條圖示（純裝飾，對輔助科技隱藏），顏色跟著文字色 currentColor。
// 僅（swords）是手寫路徑。
const ICONOIR = {
  bolt: Flash,
  medal: Medal,
  compass: Compass,
  check: Check,
  flag: TriangleFlag,
  lock: Lock,
  play: Play,
};

const PATHS = {
  swords: <path d="M4 4h3l11 11M4 4v3l11 11M20 4h-3l-4 4M20 4v3l-4 4M4 20l4-4M20 20l-4-4M13 19l6-6M5 13l6 6" />,
};

export default function Icon({ name, className = "" }) {
  const IconoirIcon = ICONOIR[name];
  if (IconoirIcon) {
    // 線條粗細和手寫圖示一致（2）；尺寸由 CSS 的 .icon 決定
    return <IconoirIcon className={`icon ${className}`} strokeWidth={2} aria-hidden="true" focusable="false" />;
  }

  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

// 品牌標誌：亮綠方塊裡的技能節點
export function BrandLogo() {
  return (
    <svg className="brand-logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--color-primary)" />
      <path d="M12 16h5M17 10.5v11M17 10.5h4M17 21.5h4" fill="none" stroke="var(--color-bg)" strokeWidth="1.8" />
      <g fill="var(--color-bg)">
        <rect x="6" y="12.5" width="7" height="7" rx="1.5" />
        <rect x="20" y="7" width="7" height="7" rx="1.5" />
        <rect x="20" y="18" width="7" height="7" rx="1.5" />
      </g>
    </svg>
  );
}
