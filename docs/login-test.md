# 登入功能測試文件（V-Model）

測試日期：2026-12-08　分支：`feature/auth-google-login`

## 總覽

| 層級 | 設計 | 測試 | 結果 |
|---|---|---|---|
| 需求 ↔ 驗收測試 | 使用者可用 Google 帳號，或 Email 加密碼登入 | 兩種方式都能登入成功並進入系統 | Email ✅<br>Google 待手動驗收 |
| 規格 ↔ 系統測試 | 已完成角色設定者進入學習頁，未完成者進入選擇角色頁<br>登入失敗時顯示對應訊息 | 見「系統測試」 | 11 通過、3 待測 |
| 架構 ↔ 整合測試 | 前端 → 登入 API → 會員資料庫，成功後建立登入 session | 見「整合測試」 | 10 通過 |
| 細節設計 ↔ 單元測試 | 密碼比對、錯誤次數限制、Google 憑證驗證 | 見「單元測試」 | 5 通過 |

## 系統測試

測試方式：本機前端與後端、暫存資料庫，在瀏覽器以腳本操作登入頁。

> 錯誤次數限制採預設值：15 分鐘內失敗 5 次，鎖定 5 分鐘。

| 編號 | 情境 | 預期結果 | 結果 |
|---|---|---|---|
| ST-01 | Email 登入，已完成角色設定 | 進入學習頁 `/skillmap` | ✅ |
| ST-02 | Email 登入，未完成角色設定 | 進入選擇角色頁 `/onboarding` | ✅ |
| ST-03 | Google 登入，已完成角色設定 | 彈窗選帳戶後進入學習頁 | ⬜ 需真實 Google 帳號 |
| ST-04 | 用未註冊的 Google 帳號按登入 | 自動建立帳號，進入選擇角色頁 | ⬜ 需真實 Google 帳號 |
| ST-05 | Email 未填或格式錯誤 | 顯示「請輸入有效的 Email」，不送出 | ✅ |
| ST-06 | 密碼未填 | 顯示「請輸入密碼」，不送出 | ✅ |
| ST-07 | 密碼錯誤 | 顯示「Email 或密碼錯誤。」 | ✅ |
| ST-08 | Email 未註冊 | 訊息與 ST-07 相同，不透露帳號是否存在 | ✅ |
| ST-09 | 只用 Google 註冊的帳號，改用密碼登入 | 訊息與 ST-07 相同 | ✅ |
| ST-10 | 連續失敗 5 次後再試 | 顯示「嘗試次數過多，請 5 分鐘後再試」 | ✅ |
| ST-11 | 停權帳號登入 | 顯示「此帳號已被停權」 | ✅ |
| ST-12 | 點顯示／隱藏密碼 | 密碼在明碼與遮蔽間切換 | ✅ |
| ST-13 | 關閉 Google 彈窗 | 留在登入頁，維持未登入 | ⬜ 需手動操作 |
| ST-14 | 點「忘記密碼？」或「還沒有帳號？註冊」 | 前往對應頁面 | ✅ |

## 整合測試

Google 項目以模擬的驗證結果測試，不會連到 Google。

| 編號 | 測試項目 | 預期結果 | 結果 |
|---|---|---|---|
| IT-01 | `POST /api/auth/login` 成功 | 回傳會員資料，設定 `sid` cookie，建立 session | ✅ |
| IT-02 | `POST /api/auth/login` 失敗 | 回傳 401 `INVALID_CREDENTIALS`，不建立 session | ✅ |
| IT-03 | 超過失敗次數 | 回傳 429 `TOO_MANY_ATTEMPTS` | ✅ |
| IT-04 | 登入成功後 | 先前的失敗次數清除 | ✅ |
| IT-05 | `POST /api/auth/google`（已綁定帳號） | 登入原帳號，不重複建立 | ✅ |
| IT-06 | Google 的 Email 與密碼帳號相同 | 綁定到原帳號 | ✅ |
| IT-07 | 帳號已綁定另一個 Google 帳號 | 回傳 409 `GOOGLE_ACCOUNT_MISMATCH` | ✅ |
| IT-08 | 停權帳號用 Google 登入 | 回傳 403 `ACCOUNT_SUSPENDED`，不建立 session | ✅ |
| IT-09 | `GET /api/me` 帶登入 cookie | 回傳目前會員資料 | ✅ |
| IT-10 | `POST /api/auth/logout` | 刪除 session，清除 cookie | ✅ |

## 單元測試

| 編號 | 測試項目 | 預期結果 | 結果 |
|---|---|---|---|
| UT-01 | 密碼比對 | 正確密碼通過，錯誤密碼不通過 | ✅ |
| UT-02 | 錯誤次數限制 | 達上限後鎖定，時間到後解除 | ✅ |
| UT-03 | Google 憑證無效 | 回傳 `INVALID_GOOGLE_CREDENTIAL` | ✅ |
| UT-04 | Google Email 未驗證 | 回傳 `GOOGLE_EMAIL_UNVERIFIED` | ✅ |
| UT-05 | 未設定 Google Client ID | 回傳 `GOOGLE_NOT_CONFIGURED` | ✅ |

## 自動化測試檔案

| 檔案 | 涵蓋項目 |
|---|---|
| `backend/test/login.integration.test.js` | IT-01～04、IT-09、IT-10、UT-01、UT-02 |
| `backend/test/google-auth.integration.test.js` | IT-05～08 |
| `backend/test/google-auth.test.js` | UT-03、UT-04 |
| `backend/test/google-auth-unconfigured.test.js` | UT-05 |

執行 `npm run test:api` 需先設定獨立的測試資料庫 `TEST_DATABASE_URL`。
