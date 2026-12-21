## 1. 準備

- [x] 1.1 在從 `main` 開出的新分支上實作（不含 `feature/introduce-redesign` 的 commit），並記下改動前的基準：`npm run lint` 的輸出，以及 `/skillmap`、`/demo`、`/dashboard`、`/profile` 在 1280px、1024px、375px 的截圖。驗證：`git log main..HEAD` 沒有介紹頁改版的 commit，基準紀錄存在。

## 2. 擴充保留的元件

- [x] 2.1 [after: 1.1] 實作 Sidebar offers three destinations（導覽項目獨立成資料模組 `navItems.js`）與 Current page is marked（目前頁面沿用 activePage）：三項依序呈現、站內換頁、品牌連結到 `/skillmap`、移除停用按鈕分支與其樣式、新增 dashboard 圖示。驗證：先寫 `navItems.test.js`（比對三項的 `key`、`label`、`href` 與順序）並看到它失敗，實作後 `node --test src/page/shared-components/sidebar/navItems.test.js` 通過；在 `/profile` 手動確認「個人檔案」帶 `aria-current="page"`。
- [x] 2.2 [after: 2.1] 實作 Narrow screens use a drawer（抽屜開關狀態留在頁面、斷點分為三段），並讓 `/profile` 接上漢堡按鈕與開關狀態、`ProfilePage.css` 欄寬跟著 `--sidebar-width` 與 940px 單欄。元件自行 import `style.css`。驗證：`/profile` 在 375px 可用關閉按鈕、遮罩、Escape、點項目關閉抽屜且焦點行為符合 spec；1024px 只顯示圖示；1280px 為完整側欄。

## 3. 逐頁遷移

- [x] 3.1 [after: 2.2] 實作 Member pages show the same identity summary 的資料來源（使用者資料由共用 hook 提供 `useSidebarMember`），並將正式版 `/skillmap` 遷移到保留的元件；欄寬統一用 --sidebar-width（移除 `skill-map.css` 的覆寫）。驗證：登入與未登入各開一次 `/skillmap`，使用者區塊符合 spec；三種寬度版面無重疊，圖示大小與 `/profile` 一致。
- [x] 3.2 [after: 3.1] 將 `/demo` 遷移到保留的元件，滿足 Demo does not read member data：訪客暱稱與示範進度、「學習地圖」為目前頁面、抽屜可開關。驗證：開 `/demo` 時網路請求沒有會員資料端點；三種寬度版面正常。
- [x] 3.3 [after: 3.2] 將 `/dashboard` 遷移到保留的元件並使用 `useSidebarMember`：「學習儀錶板」為目前頁面、第一欄改用 `--sidebar-width`、`DashboardHeader` 的漢堡按鈕可開關抽屜。驗證：三種寬度版面正常；375px 抽屜與焦點行為符合 spec；登入後暱稱、頭像、等級、經驗值與 `/profile`、`/skillmap` 相同。

## 4. 收尾

- [x] 4.1 [after: 3.3] 保留 sidebar 資料夾的元件並移除舊元件：刪除 `shared-components/Sidebar.jsx` 與 `Sidebar.css`，清掉只為舊元件存在的樣式（例如 `DashboardHeader.css` 的 `.mobile-nav-close`）。驗證：搜尋 `shared-components/Sidebar.jsx` 的 import 為零；`npm run build` 通過；`npm run lint` 相較 1.1 基準無新增錯誤。
- [x] 4.2 [after: 4.1] 依 design 的驗收清單回歸檢查：四個頁面在三種寬度對照 1.1 截圖，除 sidebar 與其欄寬外沒有非預期的版面或配色變化（`/profile` 品牌圖示若由 40px 變為 32px 屬預期）。驗證：逐頁逐寬度的檢查結果記錄在回報中。
