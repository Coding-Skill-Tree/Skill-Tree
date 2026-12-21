## Summary

學習地圖、學習儀錶板、個人檔案三頁改用同一個 sidebar 元件，導覽只保留這三個項目，手機版用側邊抽屜，使用者資料三頁一致。

## Motivation

專案目前有兩個 sidebar 元件：`src/page/shared-components/Sidebar.jsx`（學習地圖、儀錶板、`/demo`）與 `src/page/shared-components/sidebar/Sidebar.jsx`（個人檔案）。兩者都沒有「學習儀錶板」項目，個人檔案頁的「學習地圖」只連到頁內錨點、到不了 `/skillmap`，三頁顯示的使用者資料也不同（真實暱稱、「—」、寫死的 Lv.1／100 XP）。

## Proposed Solution

- 以 `src/page/shared-components/sidebar/` 作為唯一的 sidebar 元件。
- 導覽項目改為三項：學習地圖 `/skillmap`、學習儀錶板 `/dashboard`、個人檔案 `/profile`；目前頁面由頁面傳入的 `activePage` 標示（`/demo` 標示學習地圖）。
- 移除「任務清單」「練習紀錄」「成就徽章」。
- 連結改為站內換頁；左上角「Skill Tree」連到 `/skillmap`。
- 寬度 940px 以下改為由漢堡按鈕開啟的側邊抽屜，取代個人檔案頁現有的上方橫向選單。
- `/skillmap`、`/dashboard`、`/profile` 顯示會員暱稱、角色頭像，以及由本機示範進度算出的等級與經驗值；`/demo` 維持訪客資料，不讀取會員帳號。
- 刪除舊的 `Sidebar.jsx` 與 `Sidebar.css`。

## Non-Goals (optional)

（見 design.md 的 Goals / Non-Goals。）

## Alternatives Considered (optional)

- 以舊的 `shared-components/Sidebar.jsx` 為準：改動較少，但使用者決定以個人檔案頁的外觀為準。
- 不合併、兩個元件各自改項目：之後每次調整要改兩處，兩邊外觀持續不同。
- 手機版沿用上方橫向選單：不需寫抽屜，但使用者決定保留側邊抽屜。

## Impact

- Affected specs: sidebar-navigation（新增）
- Affected code:
  - Modified:
    - src/page/shared-components/sidebar/Sidebar.jsx
    - src/page/shared-components/sidebar/Icon.jsx
    - src/page/shared-components/sidebar/style.css
    - src/page/member/profile/ProfilePage.jsx
    - src/page/member/profile/ProfilePage.css
    - src/page/skill-map/SkillMapPage.jsx
    - src/page/skill-map/DemoSkillMapPage.jsx
    - src/page/skill-map/style/skill-map.css
    - src/page/dashboard/Dashboard.jsx
    - src/page/dashboard/Dashboard.css
    - src/page/dashboard/components/DashboardHeader/DashboardHeader.css
  - New:
    - src/page/shared-components/sidebar/navItems.js
    - src/page/shared-components/sidebar/navItems.test.js
    - src/page/shared-components/sidebar/useSidebarMember.js
  - Removed:
    - src/page/shared-components/Sidebar.jsx
    - src/page/shared-components/Sidebar.css
