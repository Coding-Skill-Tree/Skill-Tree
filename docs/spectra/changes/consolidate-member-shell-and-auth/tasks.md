## 1. 共用元件與驗證搬到 auth（共用元件與驗證搬到 auth 資料夾；Shared auth components and validators）

- [x] 1.1 （spec：Shared auth components and validators）新增 `src/page/auth/utils/validators.js`（合併 Email 與密碼驗證，規則與訊息逐字不變）與 `validators.test.js`。完成時 spec 範例表的 5 個輸入得到指定結果。驗證：`node --test src/page/auth/utils/validators.test.js` 通過。
- [x] 1.2 [after: 1.1] 把登入、註冊、忘記密碼、重設密碼頁的驗證引用改到新模組，刪除 `forget_pwd/utils/validators.js` 與 `reset_pwd/utils/validators.js`。完成時註冊頁不再從 `reset_pwd` 取驗證函式。驗證：`grep -rn "reset_pwd/utils\|forget_pwd/utils" src` 無結果；`npm run build` 通過。
- [x] 1.3 [after: 1.2] 把 `FloatingNotice`、`AuthCard`（含 CSS）搬到 `src/page/auth/components/`，更新登入、註冊、忘記密碼、重設密碼、個人檔案頁引用並刪除舊資料夾。完成時五頁通知 4 秒後消失、卡片外觀不變。驗證：`npm run build` 通過；`grep -rn "forget_pwd/components" src` 無結果；手動開啟忘記密碼頁與個人檔案儲存失敗情境確認通知出現。

## 2. 認證頁外框與 Google 登入（認證頁共用 AuthLayout；Google 登入共用處理；認證表單共用 CSS；Uniform authentication page layout；Single Google sign-in handling）

- [x] 2.1 （spec：Uniform authentication page layout）[after: 1.3] `AuthLayout` 改以 `page`（login／register／forgotPassword／resetPassword）決定標題 `<名稱>｜Skill Tree`，unmount 還原標題；忘記密碼與重設密碼頁改用 `AuthLayout`；移除 `AuthLink` 與 `LinkComponent`，`AuthHeader` 直接用 router `Link`。完成時四頁標題正確、頁首登入／註冊按鈕不整頁重載。驗證：手動開啟四頁檢查 `document.title` 與切頁不重載；`npm run lint` 與 `npm run build` 通過；`grep -rn "AuthLink\|LinkComponent" src` 無結果。
- [x] 2.2 （spec：Single Google sign-in handling）[after: 1.3] 新增 `src/page/auth/hooks/useGoogleSignIn.js`，登入與註冊頁改用。完成時成功依 `onboardingCompleted` 導向建立角色頁或學習地圖（replace），白名單錯誤碼顯示伺服器訊息，其餘顯示 `系統錯誤，請稍後再試。`。驗證：新增錯誤碼轉訊息的純函式單元測試並以 `node --test` 通過；`grep -rn "GOOGLE_ACCOUNT_MISMATCH" src` 只剩一處。
- [ ] 2.3 [after: 2.1, 2.2] 新增 `src/page/auth/auth-form.css`，合併登入與註冊頁相同的 CSS（類別改共用 `st-auth__*`），兩頁 CSS 只留各自獨有規則。完成時兩頁在 1280px 與 375px 寬度的版面與改動前一致。驗證：改動前後各截圖比對；`npm run build` 通過。

## 3. 頁首與側邊欄清理（PageHeader 與 Sidebar 移除訪客殘留；Page header has no placeholder controls；Sidebar is for logged-in members only）

- [x] 3.1 （spec：Page header has no placeholder controls）`PageHeader` 移除通知按鈕與紅點、`showLogout`、`onAvatarClick`、`avatarSrc` 自動抓取，刪除 `useMemberAvatar.js`；`AvatarMenu` 移除 `onAvatarClick`；清掉相關 CSS（`st-notification-*`）與過時註解。完成時頁首只有品牌與頭像，頭像在寬螢幕開登出選單、窄螢幕（≤940px）開手機抽屜。驗證：`grep -rn "useMemberAvatar\|onNotificationClick\|st-notification\|onAvatarClick\|showLogout" src` 在 PageHeader／AvatarMenu 無結果；手動在桌機與 375px 檢查頭像行為；`npm run build` 通過。
- [x] 3.2 （spec：Sidebar is for logged-in members only）[after: 3.1] `Sidebar` 移除 `isMemberLoading` 與 `showLogout`（登出固定顯示於手機抽屜底部），四個使用頁（skill-map、dashboard、learning-materials、profile）同步移除這兩個 prop，更新過時註解。完成時抽屜底部一定有登出按鈕、暱稱與頭像照常顯示。驗證：`grep -rn "isMemberLoading\|showLogout" src` 無結果；手動開啟抽屜確認登出可用；`npm run lint` 與 `npm run build` 通過。

## 4. 個人檔案與會員服務（合併個人資料更新函式；ProfilePage 使用 useSidebarMember；Single profile update API function）

- [x] 4.1 （spec：Single profile update API function）[after: 1.3] 刪除 `memberAuth.js` 的 `completeOnboarding`，`CharacterCreatePage` 改呼叫 `updateMe`。完成時建立角色與個人檔案編輯都以 `PATCH /me/profile` `{ username, avatarId }` 送出。驗證：`grep -rn "completeOnboarding" src` 無結果；在 `npm run dev` 完整走一次建立角色與編輯暱稱；`npm run build` 通過。
- [x] 4.2 [after: 3.2] `ProfilePage` 改用 `useSidebarMember()` 取得 nickname、avatar、stats，不再自己組合。完成時個人檔案頁的側邊欄資料與學習地圖頁相同，儲存暱稱後側邊欄同步更新。驗證：手動編輯暱稱並確認側邊欄更新；`node --test` 中 `memberSynchronization.test.js` 通過；`npm run build` 通過。

## 5. 最終驗收

- [ ] 5.1 [after: 2.3, 4.1, 4.2] 全面檢查。完成時 `npm run lint`、`npm run build`、`node --test` 全數通過，且 design 驗收標準 3 的 grep 檢查全部無殘留。驗證：逐項執行並貼出結果；在 `npm run dev` 以桌機與 375px 走過登入、註冊、忘記密碼→重設密碼、個人檔案、登出。
