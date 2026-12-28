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
