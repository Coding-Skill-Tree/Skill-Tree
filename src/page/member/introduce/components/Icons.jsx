// 介紹頁用的線條圖示（純裝飾，對輔助科技隱藏），顏色跟著文字色 currentColor。
const PATHS = {
  bolt: <path d="M13 3 5 13.5h6L10 21l9-11.5h-6Z" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5Z" />
    </>
  ),
  swords: <path d="M4 4h3l11 11M4 4v3l11 11M20 4h-3l-4 4M20 4v3l-4 4M4 20l4-4M20 20l-4-4M13 19l6-6M5 13l6 6" />,
  medal: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="m8.5 14-1.5 7 5-2.5 5 2.5-1.5-7" />
      <circle cx="12" cy="9" r="2" />
    </>
  ),
  play: <path d="M8 5v14l11-7Z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  flag: <path d="M6 21V4h11l-2 4 2 4H6" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
};

export default function Icon({ name, className = "" }) {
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
