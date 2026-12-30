## Context

2026-12-17 對側邊欄、header、個人檔案、登入、註冊、忘記密碼、重設密碼做了程式檢查（結論見 proposal 的 Motivation）。前端是 React + react-router，測試用 `node:test`（例如 `navItems.test.js`），另有 `npm run lint`、`npm run build`。所有受保護頁面都包在 `RequireMember` 內，`/demo` 已導向 `/skillmap`，所以訪客分支已無使用者。

另有一個進行中的 change `unify-sidebar-navigation`（程式已實作，尚未封存），其文件仍提到 `/demo` 訪客資料與 `DemoSkillMapPage`。本 change 不修改該 change 的文件。

## Goals / Non-Goals

**Goals:**

- 共用元件與驗證搬到 `src/page/auth/`，頁面資料夾只放自己的東西。
- 移除訪客殘留與永遠不能點的通知鈴鐺。
- 四個認證頁共用外框與頁面標題邏輯；Google 登入處理與 CSS 各只剩一份。
- 每個階段結束時 `npm run lint`、`npm run build`、`node --test` 都通過。

**Non-Goals:**

- **不動任何 `ROUTES` 或路徑字串**：各頁既有的 `ROUTES` 常數、Sidebar／PageHeader 的 `/skillmap`、`navItems.js`、`App.jsx`、介紹頁、quiz、學習教材等維持原狀（目前沒有改路徑需求，且全站替換涉及他人負責頁面）。
- 不改後端 API、錯誤碼、密碼與暱稱規則、視覺樣式（顏色、間距、字級）。
- 不實作通知功能；鈴鐺移除，之後做通知時再加回。
- 不整併 `memberCache.js` 與 `useMemberXp` 的快取邏輯（有 `memberSynchronization.test.js` 保護，風險高）。
- 不處理 `Sidebar/Icon.jsx` 與 `skill-map/components/Icon.jsx` 的重複。

## Decisions

### 共用元件與驗證搬到 auth 資料夾

- `FloatingNotice`、`AuthCard` 搬到 `src/page/auth/components/`。
- `validateEmail`、`normalizeEmail`、`validatePassword`、`validateConfirm` 與 `MESSAGES` 合併為 `src/page/auth/utils/validators.js`；規則與訊息字串逐字不變。
- 舊檔案在所有引用改完後刪除（expand → migrate → contract）。

### 認證頁共用 AuthLayout

`AuthLayout` 取得 `page`（`login | register | forgotPassword | resetPassword`），內部以對照表決定標題：登入、註冊、忘記密碼、重設密碼，格式 `<名稱>｜Skill Tree`；mount 時設定、unmount 時還原，並捲到頁面頂端（維持現有行為）。`AuthHeader` 直接使用 router `Link`；`AuthLink` 與 `LinkComponent` 移除。`CharacterCreatePage` 仍使用 `AuthHeader`（`showNav={false}`、`homePath={null}`），不套 `AuthLayout`（建立角色頁有自己的標題與外框）。

理由：目前登入／註冊用 `AuthLayout`，忘記／重設自己包 `div.auth-page`，頁面標題不一致。
注意：`AuthHeader` 的 `homePath` 預設是一般連結 `<a>`（整頁載入介紹頁，與 `Brand` 在介紹頁的用法一致），保持不變。

### Google 登入共用處理

新增 hook `useGoogleSignIn({ onNotice, setSubmitting })`（放 `src/page/auth/hooks/`），封裝：呼叫 `googleAuth`、依 `onboardingCompleted` 導向 onboarding 或學習地圖（`replace: true`，沿用目前登入頁使用的路徑常數）、白名單錯誤碼顯示伺服器訊息、其餘顯示通用訊息 `系統錯誤，請稍後再試。`。登入與註冊兩頁改為使用此 hook。

理由：兩頁各有一份逐行相同的程式與錯誤碼清單，白名單漏改就會行為分叉。
替代方案：把邏輯塞進 `GoogleButton`——按鈕會因此依賴 router 與頁面狀態，拒絕。

### 認證表單共用 CSS

新增 `src/page/auth/auth-form.css`，收容登入與註冊頁相同的規則（面板外框、legend、分隔線、按鈕、送出按鈕間距、600px 以下的 media query），類別改為共用的 `st-auth__*`。兩頁的 CSS 只保留各自獨有的規則。視覺結果需與現狀一致。

### PageHeader 與 Sidebar 移除訪客殘留

- `PageHeader`：移除 `showLogout`、`onAvatarClick`、`onNotificationClick` 與通知按鈕（含紅點）；`avatarSrc` 改為必填語意（頁面都已傳入，值可為 `null` 代表預設頭像）；不再呼叫 `useMemberAvatar`，該檔刪除。頭像一律使用 `AvatarMenu`。
- `AvatarMenu`：移除 `onAvatarClick`。
- `Sidebar`：移除 `isMemberLoading`、`showLogout`（登出按鈕固定顯示在抽屜底部）；`useSidebarMember` 提供的後備暱稱保留。
- 使用 `<Sidebar>` 的 skill-map、dashboard、learning-materials、profile 頁同步移除這兩個 prop（每次傳的值都相同，不改變行為）。
- 同步更新這些元件上方已過時的註解（例如「訪客頁」「/demo」）。

### 合併個人資料更新函式

`memberAuth.js` 刪除 `completeOnboarding`，只留 `updateMe`；`CharacterCreatePage` 改呼叫 `updateMe`。

### ProfilePage 使用 useSidebarMember

`ProfilePage` 改為 `const member = useSidebarMember()`，與 skill-map、dashboard 一致；`avatar`、`nickname`、`stats` 不再自己組合。個人檔案頁需要的 `updateMember` 仍來自 `useMember()`。

## Implementation Contract

**Behavior（使用者可觀察）**

- 所有頁面的導覽、重新導向、登出後落點與現在相同。
- 頁首不再有通知鈴鐺與紅點；其餘外觀不變。
- 忘記密碼頁標題為 `忘記密碼｜Skill Tree`，重設密碼頁為 `重設密碼｜Skill Tree`；登入、註冊維持現有標題。
- 認證頁頁首的「登入／註冊」按鈕使用站內換頁（不整頁重載）。
- 表單驗證規則與訊息逐字不變；API 呼叫內容不變。

**介面 / 資料形狀**

- `src/page/auth/utils/validators.js`：匯出 `normalizeEmail`、`validateEmail`、`validatePassword`、`validateConfirm`、`MESSAGES`。
- `useGoogleSignIn`：回傳 `handleCredential(credential)`；失敗時以 `{ id, text }` 通知格式呼叫 `onNotice`。
- `memberAuth.js` 不再匯出 `completeOnboarding`。

**失敗模式**：Google 登入失敗規則見 spec；其餘頁面的錯誤處理不變。

**驗收標準**

1. `npm run lint` 無新增錯誤；`npm run build` 成功；`node --test` 全數通過（`navItems.test.js` 不需修改）。
2. 新增 `src/page/auth/utils/validators.test.js`，涵蓋 spec 範例表的 5 個輸入。
3. `grep` 檢查：沒有 `useMemberAvatar`、`AuthLink`、`LinkComponent`、`completeOnboarding`、`showLogout`、`isMemberLoading`、`onNotificationClick`、`st-notification` 的殘留引用。
4. 手動檢查（`npm run dev`）：四個認證頁與個人檔案頁在桌機與 375px 寬度下版面與改動前一致；忘記／重設頁分頁標題正確；頭像選單與手機抽屜可開啟並可登出；登入、註冊、Google 失敗訊息顯示正常。

**範圍**

- 範圍內：shared-components 中的 `PageHeader`／`AvatarMenu`／`Sidebar` 清理、使用 `<Sidebar>` 的四個頁面移除兩個 prop、auth、member 底下的登入／註冊／忘記／重設／onboarding／profile、`memberAuth.js`。
- 範圍外：任何 `ROUTES` 或路徑字串的合併／替換；quiz、介紹頁；後端；視覺樣式調整；`unify-sidebar-navigation` 的文件。

## Risks / Trade-offs

- [搬檔遺漏引用造成 build 失敗] → 採 expand → migrate → contract：先新增新檔、逐批改引用、最後刪舊檔；每批跑 `npm run build`。
- [共用 CSS 合併造成登入／註冊頁細微視覺位移] → 合併前後在 1280px 與 375px 比對畫面；合併時保留各頁獨有的選擇器。
- [移除 `LinkComponent` 後 `AuthHeader` 在 router 外使用會壞] → 目前 `CharacterCreatePage` 與四個認證頁都在 Router 內；若日後要獨立使用再另行處理。
- [`AuthLayout` 套到忘記／重設頁後捲動與標題行為改變] → 屬預期（spec 已明列）；兩頁原本沒有此行為。
- [個人檔案頁改用 `useSidebarMember` 可能多一次 XP 請求] → `useSidebarMember` 內部就是呼叫 `useMemberXp`，與現況相同，不會增加請求。
- [`Sidebar` 移除 prop 後某頁漏改] → 多傳的 prop 在 React 中只是被忽略，不會壞；以 grep 驗收殘留。
