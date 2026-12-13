# 註冊功能測試文件（V-Model）

測試日期：2026-12-08　分支：`feature/auth-google-login`

## 總覽

| 層級 | 設計 | 測試 | 結果 |
|---|---|---|---|
| 需求 ↔ 驗收測試 | 使用者可用 Google 帳號，或 Email 加密碼註冊 | 兩種方式都能註冊成功，並進入選擇角色頁 | Email ✅（實際收信待測）<br>Google 待手動驗收 |
| 規格 ↔ 系統測試 | Google 註冊：彈窗選帳戶後跳到選擇角色<br>Email 註冊：輸入 Email、密碼、確認密碼後跳到選擇角色，並寄送歡迎信 | 見「系統測試」 | 4 通過、1 部分通過、4 待測 |
| 架構 ↔ 整合測試 | 前端 → 註冊 API → 會員資料庫<br>Email 註冊另呼叫寄信服務 | 見「整合測試」 | 4 通過 |
| 細節設計 ↔ 單元測試 | 格式驗證、密碼雜湊、Google 憑證驗證 | 見「單元測試」 | 5 通過 |

## 系統測試

測試方式：本機前端與後端、暫存資料庫，在瀏覽器以腳本操作註冊頁。

> 驗收實際收信需先設定 SMTP；未設定時，本機只會把信件內容印在後端 console。

| 編號 | 情境 | 預期結果 | 結果 |
|---|---|---|---|
| ST-01 | Google 新帳號註冊 | 彈窗選帳戶後註冊成功，跳到選擇角色 | ⬜ 需真實 Google 帳號 |
| ST-02 | Email 註冊（含確認密碼） | 跳到選擇角色 `/onboarding`，收到歡迎信 | ⚠️ 跳轉通過，歡迎信內容出現在後端 console；實際收信待測 |
| ST-03 | Google 帳號已完成角色設定 | 直接登入，進入學習頁 | ⬜ 需真實 Google 帳號 |
| ST-04 | Google 的 Email 已用密碼註冊過 | 綁定到原帳號，不重複建立 | ⬜ 需真實 Google 帳號（API 已由 IT 測試涵蓋） |
| ST-05 | Email 已註冊 | 顯示「此 Email 已註冊」 | ✅ |
| ST-06 | Email 格式錯誤 | 顯示「請輸入有效的 Email」，不送出 | ✅ |
| ST-07 | 密碼不是 8–25 個英數字，或未同時含字母和數字 | 密碼欄位標示紅框（下方保留規則說明），不送出 | ✅ |
| ST-08 | 確認密碼不一致 | 顯示「兩次輸入的密碼不一致」，不送出 | ✅ |
| ST-09 | 關閉 Google 彈窗 | 留在註冊頁，不建立帳號 | ⬜ 需手動操作 |

## 整合測試

| 編號 | 測試項目 | 預期結果 | 結果 |
|---|---|---|---|
| IT-01 | `POST /api/auth/register` | 寫入 `users`、`member_profiles`，建立登入 session | ✅ |
| IT-02 | Email 註冊的密碼儲存 | 以雜湊儲存，不是明碼 | ✅ |
| IT-03 | `POST /api/auth/google`（新帳號） | 寫入 `users`、`member_profiles`、`member_auth_identities`，建立登入 session；密碼欄位為空 | ✅ |
| IT-04 | 寄信服務失敗 | 帳號仍建立成功，後端記錄錯誤 | ✅ |

## 單元測試

| 編號 | 測試項目 | 預期結果 | 結果 |
|---|---|---|---|
| UT-01 | Email 與密碼格式驗證 | 合法值通過，不合法值回傳欄位錯誤 | ✅ |
| UT-02 | 密碼雜湊 | 雜湊值不等於明碼，正確密碼可比對成功 | ✅ |
| UT-03 | Google 憑證無效 | 回傳 `INVALID_GOOGLE_CREDENTIAL` | ✅ |
| UT-04 | Google Email 未驗證 | 回傳 `GOOGLE_EMAIL_UNVERIFIED` | ✅ |
| UT-05 | 未設定 Google Client ID | 回傳 `GOOGLE_NOT_CONFIGURED` | ✅ |

## 自動化測試檔案

| 檔案 | 涵蓋項目 |
|---|---|
| `backend/test/register.integration.test.js` | IT-01、IT-02、IT-04、UT-01、UT-02 |
| `backend/test/google-auth.integration.test.js` | IT-03 |
| `backend/test/google-auth.test.js` | UT-03、UT-04 |
| `backend/test/google-auth-unconfigured.test.js` | UT-05 |

Google 項目以模擬的驗證結果測試，不會連到 Google。執行 `npm run test:api` 需先設定獨立的測試資料庫 `TEST_DATABASE_URL`。
