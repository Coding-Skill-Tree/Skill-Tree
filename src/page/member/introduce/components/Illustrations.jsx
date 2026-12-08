// 依設計稿重畫的 SVG 插圖，顏色用共用 CSS 變數。

// Banner 右側：山丘、蜿蜒的關卡路線與山頂旗子（純裝飾）
export function HeroMountain() {
  const route = "320,64 318,112 356,134 398,156 322,178 262,194 140,224 260,244 392,268 428,296";
  const nodes = route.split(" ").slice(1).map((point) => point.split(",").map(Number));
  return (
    <svg className="hero-art" viewBox="0 0 480 320" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
      <g fill="var(--color-primary)">
        <path d="M20 320 190 170 250 196 320 100 400 190 440 172 480 210V320Z" opacity="0.06" />
        <path d="M120 320 320 100 480 300V320Z" opacity="0.07" />
        <path d="M0 320 120 252 230 292 330 240 480 320Z" opacity="0.05" />
      </g>
      <polyline points={route} fill="none" stroke="var(--color-primary-strong)" strokeWidth="2.5" opacity="0.6" />
      {nodes.map(([x, y], index) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="var(--color-primary-strong)" opacity={index < 5 ? 0.9 : 0.5} />
      ))}
      <path d="M320 100V40" stroke="var(--color-text-muted)" strokeWidth="2.5" />
      <path d="M321 40 354 51 321 63Z" fill="var(--color-primary-strong)" />
      <circle cx="332" cy="51" r="3" fill="var(--color-bg)" />
    </svg>
  );
}
