// 歡迎頁面的靜態展示內容（第一階段不串接 API）。
// 手機和桌機文字不同的地方寫成 { mobile, desktop }，由 <Adaptive /> 依螢幕寬度切換。

export const SITE_NAME = "Skill Tree";
export const SITE_TAGLINE = "前端學習與實作平台";
export const COPYRIGHT = `© 2026 ${SITE_NAME} ・ ${SITE_TAGLINE}`;

export const ROUTES = {
  home: "/skilltree",
  login: "/login",
  register: "/register",
};

// 頁首錨點導覽（寬螢幕才顯示），id 要和各區塊一致
export const NAV_LINKS = [
  { id: "skills", label: "學習技能" },
  { id: "features", label: "平台特色" },
  { id: "levels", label: "關卡地圖" },
  { id: "rewards", label: "獎勵機制" },
];

export const BANNER = {
  eyebrow: "START YOUR CODING ADVENTURE",
  title: "技能解鎖，學會寫程式",
  description: {
    mobile: "用遊戲化的技能樹，一關一關學會多種程式語言，累積 XP 並解鎖成就徽章。",
    desktop:
      "用遊戲化的技能樹，一關一關學會多種程式語言。從 HTML 到 React，在互動任務中累積 XP、解鎖成就徽章，打造你的前端冒險旅程。",
  },
  ctaLabel: "開始學習",
  // 數字列只在桌機顯示
  stats: [
    { value: "5 大技能", label: "完整前端核心路線", tone: "primary" },
    { value: "100+ 關卡", label: "循序漸進實作任務", tone: "accent" },
    { value: "即時驗收", label: "測驗回饋立即升級", tone: "info" },
  ],
};

// 技能卡（純展示，不可點擊）。icon 對應 skill-map 頁 Icon 元件的圖示名稱。
export const SKILLS = [
  { id: "html", name: "HTML", icon: "html", description: { mobile: "網頁結構與基礎", desktop: "網頁結構與語意基礎" } },
  { id: "css", name: "CSS", icon: "css", description: { mobile: "樣式設計與排版", desktop: "樣式設計與響應式排版" } },
  { id: "js", name: "JavaScript", icon: "javascript", description: { mobile: "互動功能與邏輯", desktop: "互動功能與程式邏輯" } },
  { id: "react", name: "React", icon: "react", description: { mobile: "元件化前端開發", desktop: "元件化前端開發" } },
  { id: "git", name: "Git", icon: "git", description: { mobile: "版本控制與協作", desktop: "版本控制與團隊協作" } },
];

// 示意圖二選一：art 用縮圖元件（skillMap、task、growth），image 用圖檔
export const FEATURES = [
  {
    id: "skill-map",
    title: "技能樹地圖",
    icon: "compass",
    tone: "accent",
    art: "skillMap",
    artLabel: "技能樹地圖示意圖",
    description: {
      mobile: "多種程式語言的課程排成一張技能樹地圖，學習者一區一區解鎖。",
      desktop: "多種程式語言的課程排成一張技能樹地圖，學習者像冒險者一樣一區一區解鎖前進。",
    },
  },
  {
    id: "quest-learning",
    title: "闖關學習",
    icon: "swords",
    tone: "primary",
    art: "task",
    artLabel: "闖關學習示意圖",
    description: {
      mobile: "每一關教一個重點，並用選擇題檢驗，答題後立即知道對錯。",
      desktop: "每一關專注一個核心觀念，搭配選擇題與實作挑戰檢驗，作答後立即獲得結果回饋。",
    },
  },
  {
    id: "growth-record",
    title: "成長紀錄",
    icon: "medal",
    tone: "info",
    art: "growth",
    artLabel: "成長紀錄示意圖",
    description: {
      mobile: "學習者獲得 XP 並提升等級，紀錄每一次突破與成就徽章。",
      desktop: "每完成一個任務即可獲得 XP 經驗值並提升角色等級，完整記錄你的學習軌跡與徽章。",
    },
  },
];

// 關卡示意：固定的示範資料，不讀取也不寫入任何學習進度
export const LEVEL_PREVIEW = {
  eyebrow: "HTML LEARNING MAP",
  title: "HTML 學習地圖",
  goal: "能夠獨立撰寫具有正確結構、語意及表單功能的網頁。",
  // desktopOnly：手機版只顯示等級和經驗值
  stats: [
    { value: "Lv. 3", label: "目前等級" },
    { value: "2 / 20", label: "已完成節點", desktopOnly: true },
    { value: "200 XP", label: "總獲得經驗", tone: "primary" },
    { value: "10%", label: "學習進度", tone: "accent", desktopOnly: true },
  ],
  unitId: "UNIT 01",
  unitName: "認識 HTML",
  completed: 2,
  unitTotal: 5,
  total: 20,
  percent: 10,
  nodes: [
    { number: "01", title: "認識網頁與 HTML", status: "done" },
    { number: "02", title: "HTML 文件結構", status: "done" },
    { number: "03", title: "元素與屬性", status: "current", note: "完成即可獲得 +100 XP" },
    { number: "04", title: "標題與文字段落", status: "locked", note: "完成上一關後解鎖" },
    { number: "05", title: "單元基礎挑戰", status: "locked", note: "單元結算 Boss 關卡", isBoss: true, desktopOnly: true },
  ],
  statusText: { done: "已完成", current: "可查看", locked: "尚未解鎖" },
};

// 展示文案（每日挑戰、徽章名稱等，之後依實際功能調整）
export const REWARDS = {
  xp: {
    value: "+100 XP",
    note: { mobile: "通過關卡即可累積 XP 經驗值", desktop: "通過「標籤結構」關卡" },
    total: "170 XP 總獲得經驗",
    title: "XP 經驗值",
    description: "通過關卡能獲得 XP，累積你的前端戰力。",
  },
  level: {
    value: "Lv. 3",
    note: { mobile: "累積 XP 自動升級與解鎖徽章", desktop: "距離 Lv.4 還差 50%" },
    percent: 50,
    title: "等級與成就徽章",
    achievements: [
      { name: "初次啟程", description: "累積獲得 100 XP", icon: "✦" },
      { name: "探索起步", description: "累積獲得 300 XP，達到 Lv. 3", icon: "✦" },
      { name: "穩定成長", description: "完成 5 個技能", icon: "⌁" },
    ],
  },
};

export const COMING_SOON = {
  eyebrow: { mobile: "COMING SOON", desktop: "MORE REWARDS COMING SOON" },
  title: { mobile: "敬請期待 ・ 更多獎勵即將推出", desktop: "敬請期待" },
  description: "更多限定成就徽章與實作挑戰即將推出，現在就加入技能樹開始你的第一場冒險。",
  ctaLabel: "開始挑戰",
};
