// 側邊欄改為抽屜的寬度門檻，要與 sidebar/style.css 的 @media (max-width: 940px) 一致
export const MOBILE_NAV_MAX_WIDTH = 940;

export function isMobileNavLayout() {
  return window.matchMedia(`(max-width: ${MOBILE_NAV_MAX_WIDTH}px)`).matches;
}
