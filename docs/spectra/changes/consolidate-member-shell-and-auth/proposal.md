## Summary

整合側邊欄、頁首（header）、個人檔案與登入／註冊／忘記密碼／重設密碼頁之間重複與已失效的程式：共用元件與驗證搬出「忘記密碼」資料夾、移除訪客時代遺留的分支與永遠不能點的通知鈴鐺、四個認證頁共用同一個外框。路徑常數（`ROUTES`）維持現狀，不在本次範圍。

## Motivation

程式檢查（2026-12-17）發現：

- `FloatingNotice`、`AuthCard`、Email 驗證、密碼驗證放在「忘記密碼」或「重設密碼」資料夾，卻被登入、註冊、個人檔案使用。
- 登入頁與註冊頁各有一份幾乎相同的 Google 登入處理與 CSS。
- `/demo` 已改為導向 `/skillmap`，所有頁面都包在 `RequireMember` 內，但 `PageHeader`、`Sidebar` 仍留著訪客用的分支（`useMemberAvatar`、`showLogout={false}`、`isMemberLoading`、`onAvatarClick`），且通知鈴鐺沒有任何頁面傳入點擊處理，永遠是 disabled 卻一直顯示紅點。
- 登入、註冊用 `AuthLayout`（會設定頁面標題）；忘記密碼、重設密碼自己包外框，標題不會更新。
- `updateMe` 與 `completeOnboarding` 是同一支 API，`AuthLink`／`LinkComponent` 是為了「auth 獨立成 app」而留的設計，現在所有呼叫端都傳 router 的 `Link`。
- `ProfilePage` 沒有像其他三頁一樣使用 `useSidebarMember`。

## Proposed Solution

1. **共用元件搬家**：`FloatingNotice`、`AuthCard` 移到 `src/page/auth/components/`；Email 驗證與密碼驗證合併成 `src/page/auth/utils/validators.js`（保留現有規則與訊息）。
2. **清除訪客殘留**：移除 `useMemberAvatar`、`PageHeader` 的 `showLogout`、`avatarSrc===undefined` 自動抓取、`onAvatarClick`；`Sidebar` 移除 `isMemberLoading`、`showLogout`（登出固定顯示）；移除永遠 disabled 的通知鈴鐺與紅點。
3. **認證頁統一**：`AuthLayout` 涵蓋登入、註冊、忘記密碼、重設密碼，並依頁面設定 `document.title`；抽出共用的 Google 登入處理（hook）與登入／註冊共用 CSS。
4. **其他整併**：`memberAuth.js` 只留一支更新個人資料的函式；移除 `AuthLink` 與 `LinkComponent`，認證頁直接使用 router 的 `Link`；`ProfilePage` 改用 `useSidebarMember`。

## Non-Goals (optional)

（見 design.md 的 Goals / Non-Goals。）

## Alternatives Considered (optional)

- 把路徑常數合併成 `src/routes.js`（先只做認證範圍，或全站替換）：目前沒有改路徑的需求，且全站替換會動到約 20 個檔案、涉及其他人負責的頁面，效益不足，已決定不做。
- 保留通知鈴鐺等之後再做：目前使用者會看到永遠點不了的紅點，先移除，功能完成時再加回。

## Impact

- Affected specs: member-shell-and-auth（新增）
- Affected code:
  - Modified:
    - src/page/shared-components/PageHeader.jsx
    - src/page/shared-components/PageHeader.css
    - src/page/shared-components/AvatarMenu.jsx
    - src/page/shared-components/sidebar/Sidebar.jsx
    - src/page/skill-map/SkillMapPage.jsx
    - src/page/dashboard/Dashboard.jsx
    - src/page/learning-materials/LearningMaterialsPage.jsx
    - src/page/auth/components/AuthHeader.jsx
    - src/page/auth/components/AuthLayout.jsx
    - src/page/member/login/LoginPage.jsx
    - src/page/member/login/LoginPage.css
    - src/page/member/register/RegisterPage.jsx
    - src/page/member/register/RegisterPage.css
    - src/page/member/forget_pwd/ForgotPasswordPage.jsx
    - src/page/member/reset_pwd/ResetPasswordPage.jsx
    - src/page/member/onboarding/CharacterCreatePage.jsx
    - src/page/member/profile/ProfilePage.jsx
    - src/page/member/profile/components/BasicInfo/BasicInfo.jsx
    - src/services/memberAuth.js
  - New:
    - src/page/auth/utils/validators.js
    - src/page/auth/utils/validators.test.js
    - src/page/auth/hooks/useGoogleSignIn.js
    - src/page/auth/components/FloatingNotice/FloatingNotice.jsx
    - src/page/auth/components/FloatingNotice/FloatingNotice.css
    - src/page/auth/components/AuthCard/AuthCard.jsx
    - src/page/auth/components/AuthCard/AuthCard.css
    - src/page/auth/auth-form.css
  - Removed:
    - src/page/shared-components/useMemberAvatar.js
    - src/page/auth/components/AuthLink.jsx
    - src/page/member/forget_pwd/components/AuthCard/
    - src/page/member/forget_pwd/components/FloatingNotice/
    - src/page/member/forget_pwd/utils/validators.js
    - src/page/member/reset_pwd/utils/validators.js
