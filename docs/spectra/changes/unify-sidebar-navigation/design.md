## Context

- 舊元件 `shared-components/Sidebar.jsx`：用於 `/skillmap`、`/dashboard`、`/demo`，以 `NavLink` 標示目前頁面，940px 以下是抽屜（`id="dashboard-mobile-nav"`）。
- 保留的元件 `shared-components/sidebar/Sidebar.jsx`：只用於 `/profile`，以 `activePage` 標示目前頁面，用一般 `<a>` 連結；1100px 以下只剩圖示，600px 以下變成上方橫向選單。
- `App.jsx` 靜態 import 所有頁面，任何 CSS 都是全站生效。`sidebar/style.css` 除了 sidebar 之外還含 `:root` 色票、`body`、reset、`.app-layout`、`.main-content` 與技能地圖樣式，目前只由 `ProfilePage.jsx` import。
- `skill-map.css` 在 `.skill-map-page` 內把 `--sidebar-width` 設為 248px，會蓋過 `sidebar/style.css` 依寬度調整的值。
- `Dashboard.css` 的欄寬寫死為 248px／220px。
- `/demo` 的頁面文字承諾訪客不讀取會員帳號。

## Goals / Non-Goals

**Goals:**

- 三個會員頁面與 `/demo` 共用一個 sidebar 元件，行為與外觀一致。
- 移除舊元件後，其他全站樣式維持原狀。

**Non-Goals:**

- 不改 `App.jsx` 路由與 `Home.jsx` 的頂部導覽列。
- 不拆分或重寫 `sidebar/style.css` 內與 sidebar 無關的全站樣式。
- 不接正式 XP API；等級與經驗值仍來自本機示範進度。
- 不為未登入者新增導向登入頁的行為（`/profile` 既有的導向維持不變）。
- 不更動 `/demo` 導覽連結的去向（照舊可前往會員頁面）。
- 不處理儀錶板頁首固定的示範頭像與儀錶板內容區的資料。

## Decisions

### 保留 sidebar 資料夾的元件並移除舊元件

使用者決定以個人檔案頁的外觀為準。做法是先在保留的元件補齊抽屜與站內連結，再逐頁遷移，最後刪除舊檔，使每個階段都能建置。元件自行 import `style.css`，不再依賴 `ProfilePage.jsx` 的 import。

替代方案：以舊元件為準（使用者否決）。

### 導覽項目獨立成資料模組

三個項目放在 `sidebar/navItems.js`（`key`、`label`、`href`），讓 `node --test` 能在沒有 React 測試工具的情況下驗證。舊元件的「尚未開發」停用按鈕分支與其樣式一併移除。

替代方案：留在 JSX 內，只能靠人工檢查。

### 目前頁面沿用 activePage

由頁面傳 `activePage`（`map`、`dashboard`、`user`）。`/demo` 的網址對不上 `/skillmap`，依網址判斷需要另寫特例。

### 抽屜開關狀態留在頁面

沿用現有介面：頁面持有開關狀態並傳 `isMobileNavOpen`、`onCloseMobileNav`；漢堡按鈕在 `PageHeader` 或 `DashboardHeader`。元件負責遮罩、關閉按鈕、Escape 關閉、開啟時把焦點移到關閉按鈕；關閉後焦點回到漢堡按鈕由頁面處理。抽屜保留 `id="dashboard-mobile-nav"`，因兩個頁首的 `aria-controls` 指向它。

### 斷點分為三段

| 視窗寬度 | sidebar |
| --- | --- |
| 1101px 以上 | 完整側欄（沿用現有 1350px 的縮窄值） |
| 941px–1100px | 只顯示圖示的 72px 側欄 |
| 940px 以下 | 抽屜，顯示完整文字、使用者區塊與引言 |

只顯示圖示的規則必須限定在 941px 以上，否則抽屜內也會只剩圖示。600px 的上方橫向選單規則移除，`.app-layout` 改為單欄的斷點移到 940px。

### 欄寬統一用 --sidebar-width

移除 `skill-map.css` 內的 `--sidebar-width` 覆寫；`Dashboard.css` 與 `ProfilePage.css` 的第一欄改用 `--sidebar-width`，940px 以下單欄。

### 使用者資料由共用 hook 提供

新增 `useSidebarMember()`，回傳 `{ nickname, avatar, stats }`：`getMe()` 取 `username` 與 `avatarId`（對照 `AVATARS`），`useProgress()` 加 `getStats(allNodes, progress)` 算等級與經驗值。只給 `/skillmap`（正式版）與 `/dashboard` 使用。`/profile` 保留自己的 `getMe` 結果，使儲存暱稱後立即更新；`/demo` 不使用此 hook。元件本身不呼叫 API。

替代方案：元件內部呼叫 API，會讓 `/demo` 讀到會員帳號。

## Implementation Contract

**行為**

- 導覽依序為「學習地圖」`/skillmap`、「學習儀錶板」`/dashboard`、「個人檔案」`/profile`，沒有其他項目；目前頁面的連結帶 `aria-current="page"`。
- 點導覽或品牌連結是站內換頁（不整頁重新載入）；品牌連結到 `/skillmap`；點選後抽屜關閉。
- 940px 以下 `/skillmap`、`/demo`、`/dashboard`、`/profile` 都有漢堡按鈕；抽屜可用關閉按鈕、遮罩、Escape、點導覽項目關閉。

**介面**

- `Sidebar({ activePage, stats, nickname, avatar, isMobileNavOpen, onCloseMobileNav })`；`avatar` 為 `{ image, name }` 或 `null`。
- `NAV_ITEMS: Array<{ key: "map" | "dashboard" | "user", label: string, href: string }>`；`Icon` 提供同名的三個圖示。

**失敗情形**

- `getMe()` 失敗（未登入或伺服器錯誤）時不顯示錯誤：暱稱「前端學習者」、頭像「ST」，等級與經驗值照本機進度顯示，不導頁。

**驗收**

- `node --test src/page/shared-components/sidebar/navItems.test.js` 通過。
- `npm run build` 通過；`npm run lint` 不新增錯誤（以改動前的輸出為基準）。
- 在 1280px、1024px、375px 三種寬度檢查 `/skillmap`、`/demo`、`/dashboard`、`/profile`。
- `/demo` 的網路請求沒有會員資料端點。

**範圍**

範圍內：上列元件、四個頁面的接線與版面欄寬。範圍外：見 Non-Goals。

## Risks / Trade-offs

- [改 `style.css` 影響全站] → 只動 sidebar 與版面外殼的規則，改完逐頁檢查三種寬度。
- [刪除舊 `Sidebar.css` 後，其全站生效的 `.brand-icon`（40px）、`.sidebar-nav` 規則消失，`/profile` 的品牌圖示可能由 40px 變為 32px（依 CSS 載入順序推估，尚未在畫面上量過）] → 屬預期結果，以改動前截圖比對確認。
- [`.skill-map-page .ui-icon` 與 sidebar 的圖示尺寸規則權重相同] → 驗收時確認學習地圖頁與其他頁圖示大小一致。
- [本機開發資料庫缺 migration 014～016，`/api/skills` 回 500] → 學習地圖內容區顯示錯誤不影響 sidebar 驗收。
- [目前工作區在 `feature/introduce-redesign`] → 實作從 `main` 開新分支；該分支的介紹頁縮圖也 import `skill-map.css`，兩者合併時要再看一次縮圖版面。
