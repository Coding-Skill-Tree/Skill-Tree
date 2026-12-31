# Skill Tree API 契約 v1

這份文件是 A、B、C、D、E 共用的 API 對齊基準。路由以目前 Express 後端為準；沒有標示「已實作」的端點不得由前端假設存在。

互動式 API Explorer：啟動本機前端及 API 後開啟 [API Explorer](http://localhost:5173/api/docs)；機器可讀的 OpenAPI 3.0 定義在 [backend/openapi.json](../backend/openapi.json)，非 production 環境提供 `/api/openapi.json`。Explorer 直接讀取 OpenAPI，不另維護第二份路由清單；production 不提供 Explorer 或 OpenAPI HTTP 路由。此整合分支已掛載會員學習歷史、會員成就、測驗可用性、測驗建立及題目快照讀取。題庫寫入和會員停權等 Explorer 操作會修改資料，請只連本機測試資料庫。

## 共通規則

- API base path：`/api`。請求與回應使用 UTF-8 JSON；`204 No Content` 不含回應本文。
- 成功回應：`{ "success": true, "data": ... }`。
- 錯誤回應：`{ "success": false, "error": { "code": "...", "message": "...", "requestId": "...", "fields": { "field": "原因" } } }`。沒有欄位錯誤時省略 `fields`。
- HTTP 狀態：`200` 查詢／更新成功、`201` 建立成功、`204` 無本文成功、`400` 請求或欄位無效、`401` 未登入、`403` 權限不足／帳號停權、`404` 資源不存在、`409` 資料衝突、`413` 本文過大、`429` 登入嘗試過多、`503` 資料庫或相依服務暫時無法使用。
- `BIGINT` ID 與可能超過 JavaScript 安全整數的累計數值一律用十進位字串；一般計數、頁碼、等級和布林值用 JSON number／boolean。時間為 UTC ISO 8601 字串。
- 頁碼從 1 開始。搜尋關鍵字會 trim，使用不分大小寫的字面子字串比對，不把 `%`、`_` 當萬用字元。
- 瀏覽器呼叫需帶 cookie（`credentials: "include"`）。管理員 cookie 名稱為 `admin_sid`，會員 cookie 為 `sid`；兩者皆 HttpOnly、SameSite=Lax，正式環境使用 Secure。前端不得自行傳入可信任的 `userId` 來代表登入身分。
- 寫入 API 僅接受 allowlist 中的同源請求。不要把 cookie token、密碼、驗證 token 或完整的 session 資料寫入 log。
- `APP_ORIGINS` 是精確 origin allowlist，不可含路徑；production 必須明確設定且只能使用 HTTPS origin。server 啟動時會驗證連接埠、pool 大小、session TTL、登入節流值及來源網址。

## 健康檢查與資料庫

### `GET /api/health`（已實作）

不需登入。API 與資料庫可用時回傳 `200`：

```json
{ "success": true, "data": { "status": "ok", "database": "connected" } }
```

資料庫無法連線時回傳 `503 DATABASE_UNAVAILABLE`。

Schema 以 `backend/migrations/` 中有序遞增且不可回改的 SQL migrations 為唯一來源，目前為 001–016。每位組員使用獨立本機資料庫；migration runner 會鎖定、檢查 checksum，並以 transaction 套用單一 migration。開發基線為 PostgreSQL 17；團隊仍需確認共用 PostgreSQL major version。

目前的資料責任對照如下；C、D 的業務規則和寫入流程由該模組負責人確認，E 維護共用 Schema 與 migration，不替其他模組決定業務邏輯。

| Tables                                                                    | 資料責任                                  | 對齊事項                                                           |
| ------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------ |
| `users`, `member_profiles`, `member_sessions`, `email_tokens`             | 會員帳號、個人檔案、驗證與 session        | A 確認會員欄位；E 維護共用身份 Schema                              |
| `admin_accounts`, `admin_sessions`, `admin_audit_log`, `auth_rate_limits` | 後台身份、session、管理操作紀錄與登入節流 | E 維護，管理操作需可追溯                                           |
| `skill_categories`, `skills`, `skill_prerequisites`                       | 技能目錄、節點、座標與先修關係            | B 確認正式目錄 ID、排序和版本                                      |
| `questions`                                                               | 題庫與管理員維護                          | E 提供 CRUD 與資料契約；C 確認測驗取用格式                         |
| `quiz_attempts`, `quiz_attempt_questions`                                 | 測驗流程、題目快照、作答與結果            | C 確認測驗狀態和保存欄位；E 維護共用 migration                     |
| `user_skill_completions`, `user_progress_revisions`                       | 永久通過狀態及會員進度版本                | C 在通過測驗時呼叫共用 completion service；首次插入才遞增 revision |
| `user_learning_activity_history`                                          | 已完成測驗的學習歷史唯讀投影              | D 的歷史 API 讀 view；不複製 C 的 quiz attempts                    |
| `xp_outbox`, `xp_ledger`                                                  | 首通事件與實際 XP 發放帳本                | C 僅在首通時產生事件；D 定義金額、消費和重試                       |

## A：會員與管理員

### 會員登入服務

| Method | Path                              | 認證           | 用途                                                                                                       |
| ------ | --------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`              | 無             | 同交易建立會員、profile、session；`{email,password}`，成功 `201` 設定 `sid` 並回 `nextStep: "/onboarding"` |
| POST   | `/api/auth/verify-email`          | 無             | 舊版 Email 驗證連結相容端點；新註冊不再寄送驗證連結                                                        |
| POST   | `/api/auth/login`                 | 無             | 登入；`{email,password}`，建立 `sid` cookie                                                                |
| POST   | `/api/auth/google`                | 無             | Google 登入／註冊；`{credential}`，建立 `sid` cookie；新會員回 `201`                                       |
| POST   | `/api/auth/logout`                | `sid` 可有可無 | 撤銷目前會員 session，回 `204`                                                                             |
| GET    | `/api/me`                         | 會員           | 讀取目前登入會員資料                                                                                       |
| GET    | `/api/me/xp`                      | 會員           | 讀取目前登入會員已入帳的累積 XP（`xp_ledger` 加總）                                                         |
| POST   | `/api/auth/forgot-password`       | 無             | 申請密碼重設；不揭露 Email 是否註冊，統一回 `{accepted:true}`                                               |
| POST   | `/api/auth/reset-password/verify` | 無             | `{email,code}`；檢查六位數驗證碼但不消耗，成功 `204`                                                       |
| POST   | `/api/auth/reset-password`        | 無             | `{email,code,password}`；驗證碼一次性使用，回 `204` 並撤銷既有 sessions                                    |
| POST   | `/api/auth/change-password`       | 會員           | `{currentPassword,newPassword}`；回 `204`，撤銷其他 sessions                                               |
| PATCH  | `/api/me/profile`                 | 會員           | `{username,avatarId}`；更新目前會員 onboarding profile，成功回傳會員資料                                   |

`GET /api/me/xp` 需會員 session，會員 ID 僅取自已驗證的 `sid`，不接受 request 指定 `userId`。成功回傳 `{totalXp}`，`totalXp` 為非負十進位整數字串；沒有 Ledger 紀錄時回傳 `"0"`。數值只加總 `xp_ledger.amount`，不包含尚未由 D Worker 處理的 XP Outbox 事件。

XP worker 入帳時會依 `shared/levelConfig.js` 的門檻，在 ledger 交易中同步更新 `member_profiles.level`；migration 018 會回填既有會員。會員資料及管理員會員詳情讀取此持久化等級，XP 總額仍以 ledger 加總為準。

會員識別一律來自驗證過的 `sid`。新註冊會在建立 user/profile 的同一個 transaction 建立登入 session，成功回應後即可呼叫會員 API 並接續 `/onboarding`；不寄驗證信，另寄歡迎信。舊的未驗證帳號仍可透過成功的密碼重設流程補上 Email 驗證時間。停權帳號不可登入或使用會員 API。密碼只保存雜湊，session token 只以雜湊保存。

忘記密碼不揭露 Email 是否已註冊，也不回傳本次是否寄出；前端統一提示「若此 Email 已註冊，驗證碼會寄出」。每個 Email 寄送節流為 60 秒。驗證碼以密鑰 HMAC 儲存，不保存明碼；有效期限 10 分鐘、成功重設後即消耗，每個驗證碼最多 5 次錯誤輸入。寄信失敗只記錄伺服器端錯誤，不改變公開回應。production 必須在 secret store 設定至少 32 字元的 `EMAIL_CODE_SECRET`。

`POST /api/auth/login` 與 `GET /api/me` 的會員資料欄位一致：`userId`（字串）、`username`（即會員暱稱，可為 `null`）、`email`、`createdAt`、`avatarId`、`route`、`onboardingCompleted`、`hasPassword`。`userId`、`username` 對齊 A 模組第一階段會員 profile API；不要另外建立 `id`／`nickname` 別名。

`POST /api/auth/google` 的 `credential` 是 Google Identity Services 發出的 ID Token，後端驗證簽章、期限與 audience，並要求 Google Email 已驗證。比對順序：先以 Google `sub` 查 `member_auth_identities`；查不到時以 Email 比對既有會員並自動綁定；仍查不到則建立沒有密碼的新會員。回應欄位同 `/api/auth/login`，另加 `isNew`。錯誤代碼：`INVALID_GOOGLE_CREDENTIAL`（400／401）、`GOOGLE_EMAIL_UNVERIFIED`（401）、`ACCOUNT_SUSPENDED`（403）、`GOOGLE_ACCOUNT_MISMATCH`（409）、`GOOGLE_NOT_CONFIGURED`（503）。Email 相同即自動綁定的行為仍請小組 review。

本機設定：`backend/.env` 的 `GOOGLE_CLIENT_ID` 與專案根目錄 `.env` 的 `VITE_GOOGLE_CLIENT_ID` 填同一個 OAuth Client ID（網頁應用程式類型），在 Google Cloud Console 的「已授權的 JavaScript 來源」加入前端網址（例如 `http://localhost:5173`），並重啟前後端。不需要 Client Secret。

### A-08 管理員登入

| Method | Path                     | 認證                 | 用途                                                              |
| ------ | ------------------------ | -------------------- | ----------------------------------------------------------------- |
| POST   | `/api/admin/auth/login`  | 無                   | `{username,password}`；成功建立 `admin_sid`，回傳 `role`          |
| GET    | `/api/admin/me`          | 管理員               | 讀取目前管理員與 `role`                                           |
| POST   | `/api/admin/auth/logout` | `admin_sid` 可有可無 | 撤銷管理員 session，回 `204`                                      |
| GET    | `/api/admin/team`        | `owner`、`admin`      | 列出全部組員帳號；不回傳密碼雜湊或會員資料                        |
| PATCH  | `/api/admin/team/{id}`   | `owner`、`admin`      | `owner` 可管理其他組員；`admin` 僅能管理 `writer`                 |
| DELETE | `/api/admin/team/{id}`   | `owner`、`admin`      | `owner` 可刪除其他管理員或作家；`admin` 僅能刪除 `writer`         |
| GET    | `/api/admin/team/invites` | `owner`、`admin`     | `owner` 可查看全部待接受邀請；`admin` 可查看自己建立的邀請       |
| POST   | `/api/admin/team/invites` | `owner`、`admin`     | 邀請 `admin` 或 `writer`                                           |
| POST   | `/api/admin/team/invites/{id}/revoke` | `owner`、`admin` | `owner` 可撤銷任何待接受邀請；`admin` 可撤銷自己建立的邀請       |

系統提供 `owner`、`admin`、`writer` 三種組員角色。`owner` 可查看所有組員、邀請 `admin` 或 `writer`，並修改、停用或永久刪除其他管理員和作家；最高權限帳號不可修改或刪除。`admin` 可查看所有組員、邀請 `admin` 或 `writer`，但只能修改、停用或永久刪除作家；登入中的管理員不能修改或刪除自己的帳號。永久刪除會撤銷目標帳號的 sessions、撤銷該帳號建立的待接受邀請，並保留稽核紀錄。`admin` 可檢視與編輯題庫、修改題目狀態及管理玩家會員；`writer` 可檢視與編輯題目內容，但不能修改題目狀態或管理玩家會員、組員。`owner` 與 `admin` 在介面都顯示為「管理員」。新管理員不提供公開註冊，可由管理員邀請建立。登入失敗使用一致訊息並套用帳號節流；管理員 session 與會員 session 分開保存與驗證。

登入成功與 `GET /api/admin/me` 都回傳 `{ "adminId": "1", "username": "site_admin", "role": "admin" }`。管理員 ID 也是十進位字串。

### A-09 會員列表（已實作並由共用管理後台整合）

`GET /api/admin/members?keyword={文字}&page={正整數}`，需管理員 session。`keyword` 最多 100 個字，只比對暱稱或 Email；每頁固定 20 筆，依建立時間新到舊排序。同時間以 `userId` 由大到小排序。超出最後一頁的頁碼會正規化至最後一頁；沒有結果時 `totalPages` 為 1、`items` 為空陣列。

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "userId": "123",
        "username": "小明",
        "avatarId": "avatar-03",
        "email": "member@example.com",
        "createdAt": "2026-11-24T01:00:00.000Z",
        "suspended": false
      }
    ],
    "page": 1,
    "pageSize": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

尚未設定暱稱或頭像時，`username`／`avatarId` 為 `null`。列表只回傳管理介面需要的欄位，不回傳 Email 驗證 token、密碼雜湊或 session 資料。

### A-10 會員詳情與停權管理（已實作並由共用管理後台整合）

| Method | Path                                 | 認證   | 用途                                            |
| ------ | ------------------------------------ | ------ | ----------------------------------------------- |
| GET    | `/api/admin/members/:userId`         | 管理員 | 讀取會員基本與遊戲資料                          |
| POST   | `/api/admin/members/:userId/suspend` | 管理員 | 停權、撤銷該會員所有 sessions、寫入管理稽核紀錄 |
| POST   | `/api/admin/members/:userId/restore` | 管理員 | 恢復登入並寫入管理稽核紀錄                      |
| DELETE | `/api/admin/members/:userId`         | 管理員 | 移除會員個人資料並匿名保留學習紀錄、成就與 XP    |

會員刪除會清除 Email、密碼、Google 登入連結、暱稱、頭像、學習路線、會員通知、驗證 token、有效 sessions 及登入節流雜湊，並重設帳號建立時間。帳號會標記為已刪除並從管理列表隱藏。測驗紀錄、技能進度、成就、XP Outbox 與 XP Ledger 保留在匿名會員 ID 下。刪除後原 Email 可重新註冊為新帳號。此操作僅允許最高權限與一般管理員，作家無會員管理權限。

詳情 `data` 欄位：`userId`、`username`、`avatarId`、`email`、`role`、`createdAt`、`learningRoute`、`onboardingCompleted`、`googleLinked`、`suspended`、`suspendedAt`、`xp`、`level`、`courseProgress`。`xp` 為十進位整數字串；沒有活動時是 `"0"`。`courseProgress` 每筆包含 `courseName`、`currentLevel`（已完成節點數）及 `totalLevels`（啟用節點數）。

```json
{
  "success": true,
  "data": {
    "userId": "123",
    "username": "小明",
    "avatarId": "avatar-03",
    "email": "member@example.com",
    "role": "member",
    "createdAt": "2026-11-24T01:00:00.000Z",
    "learningRoute": "beginner",
    "onboardingCompleted": true,
    "googleLinked": false,
    "suspended": false,
    "suspendedAt": null,
    "xp": "1250",
    "level": 3,
    "courseProgress": [
      { "courseName": "HTML", "currentLevel": 8, "totalLevels": 15 }
    ]
  }
}
```

停權和恢復是冪等操作：重複呼叫仍回傳目前會員詳情，不重複新增狀態變更稽核紀錄。不存在或格式錯誤的 ID 回 `404 MEMBER_NOT_FOUND`。

## B：技能目錄與會員進度

| Method | Path                                      | 認證 | 用途                                                                     |
| ------ | ----------------------------------------- | ---- | ------------------------------------------------------------------------ |
| GET    | `/api/skills`                             | 無   | 讀取啟用中的分類與技能目錄                                               |
| GET    | `/api/progress`                           | 會員 | 讀取目前會員完成的技能及版本                                             |
| GET    | `/api/progress/achievements`              | 會員 | 依登入 session 讀取所有成就定義及本人已取得狀態                         |
| GET    | `/api/skills/{skillId}/quiz-availability` | 會員 | 只讀取可否開始 C v1 測驗、原因、缺少的先修 ID 和合格題數；不回題目或正解 |

`GET /api/skills` 回傳 `{catalogVersion,categories,skills}`。分類包含資料庫維護的 `description`、`goal`、`intro`、`introObjectives`，以及依 `sortOrder` 排列的 `units`（每筆含 `id`、`title`、`sortOrder`）；每個 skill 的正式識別欄位為 `skillId`，並包含 `nodeType`（`lesson`／`unit-challenge`／`final-challenge`）、`categoryId`、`unitId`、`category`、`title`、`description`、`learningItems`、`position:{x,y}`、`catalogVersion`、`sortOrder`、`prerequisiteSkillIds` 與 `tutorial`。`unitId` 對應同分類下的正式 `skill_units.id`，供教材與課程單元索引使用，不改變節點、先修、測驗或完成規則。題庫欄位 `availableQuestionCount` 使用與測驗建立相同的合格題目條件，`requiredQuestionCount` 為單次測驗門檻；`firstPassXp` 由伺服器 XP 獎勵規則提供，地圖不可另寫一份獎勵表。

`tutorial` 是節點課前教學資料，包含 `lessons`、`learningPoints`、`keyTerms`（英語術語及繁體中文對應）、`codeExample` 和 `sourceRefs`。後端依正式課程節點 ID 對應內容，依既有目錄順序帶入前一與下一節點，並提供 132 個 active 節點的教學；前端沿用現有教學視窗呈現 API 資料，不再以本機 H01 靜態物件補值。

`GET /api/progress` 回傳 `{catalogVersion,revision,completedSkillIds}`。`revision` 為十進位字串，首次為 `"0"`；完成清單中的 ID 與技能目錄 `skillId` 完全相同。技能目錄與進度使用同一個 active catalog version 計算方式。

`GET /api/progress/achievements` 需會員 session，會員 ID 只取自已驗證的 session，不接受 request 指定 `userId`。回傳所有成就定義並依定義順序排列；狀態只有 `locked`、`earned`，未取得者 `earnedAt` 為 `null`，不公開尚未持久化的 `eligible`，初版不分頁。每筆包含 `id`、`name`、`description`、`criterion:{type,threshold}`、`status`、`earnedAt`。

B×C 在 [整合討論 #1](https://github.com/Coding-Skill-Tree/Skill-Tree/issues/1) 定案統一採 B 的 `skillId`。這是唯一公開 JSON 欄位名稱；資料庫欄位用 `skill_id`。C issue 舊文中的 `skillNodeId` 應由 C adapter 對齊此契約，不另開一套欄位。

測驗模組在伺服器 transaction 中呼叫 E 的內部 `recordSkillCompletion(database, { userId, skillId, attemptId })`。`userId` 必須取自已驗證 session，attempt 必須屬於該會員與技能且已通過。首次完成才新增紀錄並遞增 revision；重複提交不重複完成或遞增。這是 backend module interface，不是瀏覽器可呼叫的通用寫入 API。

## C：題庫與測驗資料界線

管理員與作家可透過 `/api/admin/questions` 編輯題目內容，需管理員 session。只有 `owner` 與 `admin` 可以設定或修改 `status`；作家新增題目時只能儲存為草稿，編輯既有題目時不能變更狀態。題目資料使用 `skillId`、`answerMode`（`single`／`multiple`）、`choices`、`choiceExplanations`、`correctChoices`、`explanation`、`difficulty`、`status`。正解索引從 0 開始且不重複；單選一個、多選至少兩個；選項數量為 2–10。

題庫列表支援 `keyword`、`categoryId`、`status` 篩選，`sortOrder=asc|desc` 依題號排序，`page` 與 `pageSize` 控制分頁。`pageSize` 介於 1 到 100。

管理員題庫端點會回傳正解，只能由管理員 session 呼叫。不得把管理端點改成公開端點，也不得讓瀏覽器在作答前取得正解。C 負責測驗開始、抽題、答案判定、計分與歷史；E 提供 backend-only `listPublishedQuestionsForSkill(database, skillId)`，只回傳已發布、啟用、未刪除、非展示題及其答案給可信任的伺服器程式。C 的 HTTP route 不得將正解欄位回傳給瀏覽器。

正式題庫覆蓋率以每個目標技能至少 5 道符合 C 首版規格的題目為驗收門檻：已發布、啟用、未刪除、非展示題、單選、恰好 3 個選項、恰好 1 個正解，且題目與解析完整。`npm run db:question-coverage` 同時列出一般正式題數與 C 首版可用題數；目前開發 seed 是展示題，不計入正式覆蓋率。C 的五個 MVP `skillId` 清單及 ready 標記方式尚待確認，因此不能把所有 active skill 自動當成 MVP 技能。

### C 測驗 API 與資料規則

截至 2026-12-12，整合基線為最新 upstream main `e2bb5ae`；隔離整合分支已串接測驗建立、讀題、答案提交、正式結算、結果查詢與 XP 狀態。Migration 017 是 V2.2 原始題庫匯入；Migration 019 以穩定 `question_bank_code` 更新題目，並保存來源參照與作者型態，覆蓋全部 132 個目錄節點、每節點至少 5 題。隔離資料庫 migration 重跑、題庫覆蓋與管理員新增題目到 XP worker 的端對端流程已驗證；完整 API suite 仍有一項忘記密碼契約測試不一致，見[測驗整合驗收](integration-guides/c-quiz-and-completion.md)。
共用 API 已包含 migration 010、CORS `Idempotency-Key`、題庫可用性服務、歷史 projection 與 XP worker；部署及本機啟動時需另外執行 `npm --prefix backend run worker:xp`。

| Method | Path                                        | 認證     | 實作狀態／用途                                                |
| ------ | ------------------------------------------- | -------- | ------------------------------------------------------------- |
| POST   | `/api/quizzes/attempts`                     | 會員     | 建立五題測驗；body `{ skillId }`；必帶 UUID `Idempotency-Key` |
| GET    | `/api/quizzes/attempts/:attemptId`          | 同一會員 | 取得本人測驗快照與作答紀錄；不回傳正解或解析                  |
| POST   | `/api/quizzes/attempts/:attemptId/answers`  | 同一會員 | 提交單題答案 `{ ordinal, selectedChoices }`                   |
| POST   | `/api/quizzes/attempts/:attemptId/complete` | 同一會員 | 正式結算、永久通過資格與首次通過 XP Outbox 事件               |
| GET    | `/api/quizzes/attempts/:attemptId/result`   | 同一會員 | 取得正式成績、通過狀態、正解與解析                            |
| GET    | `/api/skills/{skillId}/quiz-availability`   | 會員     | E 共用服務；檢查先修條件與題庫可用性                          |
| GET    | `/api/progress/history?skillId=...`         | 會員     | E 共用歷史紀錄 API；支援 `limit` 與 `cursor`                  |

C PR #93 的冪等結果為：第一次建題 `201`；相同會員、相同 key 和相同本文重送 `200` 並回同一 attempt；同 key 換本文回 `409 IDEMPOTENCY_KEY_CONFLICT`。原 attempt 若已取消，舊 key 重送仍回 `200` 且 `status: "cancelled"`，不重啟也不另建；讀取已取消 attempt 回 `404 ATTEMPT_NOT_FOUND`。新測驗需新 key。key 以 `(session userId, key)` 唯一，資料庫儲存本文 fingerprint；詳見[Idempotency-Key 使用說明](idempotency-key-guide.md)。

### C × E 已確認的測驗流程規則

以下整理自 [PR #88 的 C × E 規格確認](https://github.com/Coding-Skill-Tree/Skill-Tree/pull/88#issuecomment-7212566961)，作為流程規則的歷史決議；端點實際欄位與狀態碼以本節 API 表及 `backend/openapi.json` 為準。

- **題庫與 MVP：** MVP 目標為 5 個技能，每個技能至少有 5 道符合 C v1 規格的正式題目；每場隨機抽 5 題。五個正式 `skillId` 和教材 ready 的正式資料來源尚待確認；未 ready 的技能不得開始測驗。
- **題型：** C v1 只使用三選一單選題，每題固定 3 個選項和 1 個正解。E 題庫仍可保留多選與 2–10 個選項供其他用途。
- **作答鎖定與回饋：** 每題提交後不得修改；返回已答題目只能檢視，不能再次作答，必須按「下一題」繼續。提交後只回饋答對／答錯，不顯示正解或解析；五題完成後才在結算頁顯示總成績、通過狀態、每題正解及解析。
- **題目識別：** 作答用 `attemptId` + `ordinal`；ordinal 從 1 開始，必須落在該 attempt 固定的五題快照範圍內。
- **取消與重開：** 舊進行中 attempt 保留資料並標記 `cancelled`；取消的測驗不可續答、不可重啟，也不列入完成歷史。相同舊 key 仍對應原 attempt；開始新測驗必須產生新 key。PR #93 目前會取消同一會員、同一技能的舊進行中 attempt，接入共用 app 時需在整合測試確認此範圍符合最終流程。
- **完成與 XP：** C 負責 eligibility、抽題、作答及判分；E 的 completion service 維護永久通過狀態與 revision，只有首次通過才 enqueue XP Outbox。已通過技能是否允許重考仍待 C 確認。
- **歷史：** 沿用 E 的 `GET /api/progress/history`，不另建重複的 C history API。C 首次載入 10 筆，後續使用 `nextCursor`；每頁沿用相同的選填 `skillId` 篩選。

C 開發分支的獨立批次驗收紀錄如下；這些數字不代替最新整合分支的資料庫驗收。

- Day 11 正式結算批次驗收：18/18 PASS。
- Day 12 正式結果與前端整合批次驗收：62/62 PASS。
- XP worker 已存在於最新 main；本整合分支會以隔離資料庫驗證首通事件、ledger 入帳與結果 API 回報。

E 的 `getQuizAvailability(database, { userId, skillId })` 和 `GET /api/skills/{skillId}/quiz-availability` 檢查 active skill、會員先修完成和符合單選三選項一個正解、內容完整的正式題數；至少五題才可開始。此服務沒有教材 ready 判斷，因為目前共用 schema 沒有 lesson publication 欄位。

`backend/src/data/tutorials.js` 是靜態範例，現有 quiz route 不以它作為 runtime gate。建立測驗的 POST 會在 transaction 內重做可用性檢查，不能只信任之前的 GET。

C 的讀題 route 不得回傳正解或解析；未作答時也不得回傳正確性。讀取已作答題目時可回傳會員自己的 `selectedChoices` 和 `isCorrect`，但不得回傳正解索引或解析。
正解只由 E 的 backend-only `listPublishedQuestionsForSkill()` 提供給可信任的 server code。正式正解及解析僅於測驗完成後透過 API05 提供給測驗擁有者。
讀題、作答、結果和 XP 查詢均以會員 session 限定本人資料；端到端驗收狀態以本次整合紀錄更新為準。

### D／C 共用學習歷史 API（E 共用路由已實作，待模組畫面串接）

`GET /api/progress/history?limit=10&skillId=html-basics&cursor=...` 需會員 session，會員 ID 一律取自 session。`skillId` 為選填篩選；`limit` 可設 1–50，預設 20，C 初次載入 10 筆並將相同 `limit` 帶到後續頁。`cursor` 是不透明 keyset token；回傳的 `nextCursor` 需原樣帶回，且每頁沿用相同 `skillId` 篩選。response data 為 `{ items, nextCursor }`；每筆目前包含 `activityId`（等於 `attemptId`）、`activityType: "quiz_attempt"`、`skillId`、`skillTitle`、`catalogVersion`、`completedAt` 及 `result: { correctCount, totalQuestions, passed }`。無紀錄時回空 `items`，不是錯誤。取消或進行中的 attempt 不列入歷史。

成功回應範例：

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "activityId": "7dc16b30-54ef-4dda-a927-36028c0a9976",
        "activityType": "quiz_attempt",
        "skillId": "html-basics",
        "skillTitle": "HTML 基礎",
        "catalogVersion": 1,
        "completedAt": "2026-11-26T02:09:08.123Z",
        "result": { "correctCount": 4, "totalQuestions": 5, "passed": true }
      }
    ],
    "nextCursor": null
  }
}
```

此 API 讀取 migration 010 的 `user_learning_activity_history` view，僅列已完成 attempt；不建立另一張測驗／學習歷史表，也不把永久通過摘要重複列成活動。使用 `completedAt DESC, activityId DESC` 的 keyset cursor，同時間的 attempt 仍有穩定順序。未來如需列出非測驗活動，由該活動的負責模組提供唯一來源，再擴充 view。

#### C 模組前端整合

- Service：`src/services/progress.js`
- Function：`getMemberHistory(skillId, limit = 10, cursor = null)`
- 沿用共用 `apiRequest()`，不重複建立後端 API。
- 使用 `URLSearchParams` 組合查詢參數。
- 第一頁預設取得 10 筆。
- 後續使用 `nextCursor` 載入更多紀錄。
- 回傳 `{ items, nextCursor }`。

#### Day 13 驗收結果

待後續整合：

- 側邊欄正式歷史紀錄。
- History Modal 與 Cursor 載入更多。
- Loading、Error、Empty State。
- 正式技能 ID 相容性確認。

驗收日期：2026-12-05。

### Day 14 — 歷史測驗紀錄 Modal 正式整合

#### 已完成功能

- QuizHistoryModal 移除 Mock Data。
- 支援 skillId、skillTitle、onClose Props。
- 串接 getMemberHistory() 正式歷史紀錄 API。
- 每次取得 10 筆歷史紀錄。
- 使用 nextCursor 進行 Cursor 分頁。
- 載入更多時保留既有紀錄。
- 最後一頁自動隱藏載入更多按鈕。
- 載入期間停用載入更多按鈕。
- 支援 Loading、Error、Empty State。
- 載入更多失敗時保留既有資料並允許重試。
- 顯示正式測驗日期、答對題數、總題數及通過狀態。

#### 驗收紀錄

- 正式 API 歷史紀錄畫面顯示。
- Cursor 分頁：2 → 4 → 6 筆。
- 最後一頁按鈕正常消失。
- Empty State 正常顯示。
- 首次 API 請求失敗處理。
- ESLint PASS。
- Vite Build PASS。
- Git Diff Check PASS。
- 已移除臨時測試 Route。
- 已恢復正式每頁 10 筆設定。

#### 跨模組整合待辦

- B 模組傳入正式 skillId 與 skillTitle。
- 父元件負責 Modal 開啟與關閉。
- 切換技能時使用 key={skillId} 重新掛載。
- 側邊欄最近 10 筆歷史紀錄整合。
- 正式技能樹入口與 Modal 串接。
- 驗證新版技能目錄的相容性。

### Day 13～15 — Migration 013 相容性整合

驗收期間：2026-12-07 ～ 2026-12-08。

#### 開發環境與版本同步

- Integration 資料庫完成 Migration 013 升級。
- 保留 Migration 012 既有測驗與學習歷史。
- 新版技能目錄使用 catalogVersion 2。
- 舊版技能已停用，歷史資料維持原始技能 ID。
- PR #110 新版技能 ID 相容性修正已合併至 main。
- feature/quiz-history 已同步 origin/main（9fb9b6e）。

#### Day 13 — 歷史紀錄 API 相容性

- 保留既有 getMemberHistory() Service。
- 支援動態 skillId 查詢。
- 舊版 html-basics 歷史紀錄正常保留。
- 新版 H01 正常回傳空陣列。
- 舊版歷史紀錄維持 catalogVersion 1。
- Cursor 分頁、排序及技能篩選正常。
- 無效 Cursor、limit 與跨技能 Cursor 請求正確拒絕。
- API 批次驗收：12/12 PASS。
- 無須修改既有 Service 程式碼。

#### Day 14 — 歷史紀錄 Modal 相容性

- 保留動態 skillId、skillTitle、onClose Props。
- 保留正式 API 與 Cursor 分頁邏輯。
- 舊版歷史紀錄使用每頁 2 筆進行分頁驗收。
- 分頁累計：2 → 4 → 6 筆。
- 最後一頁自動隱藏載入更多按鈕。
- H01 Empty State 正常顯示。
- Loading、Error State 正常運作。
- 載入更多失敗時保留原有資料。
- 解除請求封鎖後可正常重試。
- Cursor 分頁畫面驗收：6/6 PASS。
- 例外情境畫面驗收：16/16 PASS。
- 已恢復正式每頁 10 筆設定。
- 已移除臨時測試 Route。

#### Day 15 — 測驗生命週期與例外處理

##### 已完成開發

- 測驗頁關閉按鈕支援返回技能樹。
- 提交答案及正式結算期間停用關閉按鈕。
- 離開測驗不主動取消測驗或刪除已儲存答案。
- 測驗頁技能標題使用動態 attempt.skillId。
- 保留既有重新挑戰條件 !isPassed。
- 調整正式測驗結果提示文字。
- 測驗結果不直接代表目前技能樹的解鎖狀態。
- 保留既有後端 API 與共用 Service。

##### 測驗生命週期驗收

- 無效 attemptId 正確拒絕。
- 不存在及已取消的測驗正確拒絕。
- 已完成測驗可正常讀取。
- 已完成測驗不得再次提交答案。
- 重複正式結算回傳既有正式成績。
- 已完成測驗重新開啟時導向結果頁。
- 通過及未通過結果頁正常顯示。
- 結果頁 API 失敗後可重新載入。
- 舊版技能缺少教材時顯示提示。
- H01 題庫不足時正確拒絕建立測驗。
- 測驗頁關閉功能及動態標題畫面驗收通過。

#### Migration 013 累計功能驗收

| 驗收項目                | 結果       |
| ----------------------- | ---------- |
| Day 13 歷史紀錄 API     | 12/12 PASS |
| Day 14 Cursor 分頁      | 6/6 PASS   |
| Day 14 例外情境處理     | 16/16 PASS |
| Day 15 測驗生命週期 API | 9/9 PASS   |
| Day 15 結果頁畫面       | 12/12 PASS |
| Day 15 剩餘功能驗收     | 18/18 PASS |
| 累計                    | 73/73 PASS |

以上包含 Console 批次測試及手動畫面驗收。

#### 資料庫完整性確認

| 資料表                 | 測試後筆數 |
| ---------------------- | ---------: |
| quiz_attempts          |         53 |
| quiz_attempt_questions |        265 |
| user_skill_completions |          2 |
| xp_outbox              |          2 |

- 測驗總筆數維持 53 筆。
- 重複結算後未觀察到新增永久通過紀錄或 XP 事件。
- 已取得測試後資料指紋。
- 測試前後完整資料指紋比對仍待確認。
- XP Outbox 指紋僅比對事件 ID 與 payload。
- 未新增臨時題庫或測試會員。

#### 後續跨模組整合待辦

- B 模組正式技能樹入口串接。
- B 模組側邊欄最近 10 筆歷史紀錄。
- 父元件控制 History Modal 開啟與關閉。
- 切換技能時使用 key={skillId} 重新掛載。
- 正式題庫交付後驗收 H01 完整五題測驗。
- 驗收未完成測驗查詢正式結果的拒絕行為。
- 驗收提交及結算期間的關閉按鈕防護。
- 驗收新版技能首次通過及永久通過紀錄。
- 驗收新版技能歷史紀錄。
- 驗收 B 模組技能解鎖與 Progress Revision。
- 驗收 D 模組 XP Outbox 實際消費及 XP 發放。
- 確認舊版進行中測驗的後續處理政策。

### 提交測驗答案 API

- Method：POST
- Path：`/api/quizzes/attempts/:attemptId/answers`
- 認證：會員 Session Cookie
- 權限：僅允許測驗所屬會員操作
- Body：`{ ordinal, selectedChoices }`
- ordinal：1～5 的整數
- selectedChoices：恰好包含一個 0～2 的整數索引
- 成功狀態：HTTP 200
- Response data：`{ ordinal, answer: { selectedChoices, isCorrect } }`

#### 作答規則

- 僅允許 in_progress 的測驗提交答案。
- 每題提交後不得修改。
- 使用測驗正解快照進行判分。
- 同時保存 selected_choice、selected_choices、answered_at。
- 提交後僅回傳會員選取的答案及正誤結果。
- 不得回傳正解索引或解析。
- 單題提交不執行正式測驗結算。
- 重複提交不得覆寫既有答案。

#### 錯誤處理

- 400 VALIDATION_ERROR：欄位格式不合法。
- 401 UNAUTHENTICATED：未登入。
- 403：沿用共用權限錯誤處理。
- 404 ATTEMPT_NOT_FOUND：不存在、非本人或已取消。
- 409 ATTEMPT_COMPLETED：測驗已完成。
- 409 ALREADY_ANSWERED：該題已提交。
- 500 INTERNAL_ERROR：題目快照異常。
- 503：沿用共用資料庫錯誤處理。

以上新增回應欄位與錯誤碼為 C 模組實作提案，待整合確認。

#### 實作與驗收狀態

- 後端 API：已實作。
- 前端 API 串接：已實作。
- 後端功能驗收：15 項通過、0 項失敗、1 項延期。
- 前端整合驗收：11 項通過、1 項待確認（F02）。
- 已驗證正確與錯誤答案判分、資料庫寫入、
  重複提交防護、會員權限及欄位格式驗證。
- 已驗證已取消測驗防護及並行請求防護。
- 已驗證 API 02 恢復作答紀錄及回應欄位保密。
- 已完成 React 正式 API 串接、即時正誤回饋、
  作答狀態更新及答案鎖定。
- 已測試離線錯誤處理、重新提交及提交中操作防護。
- 已驗證重新整理後恢復作答紀錄。
- 後端語法檢查：通過。
- 前端 Production Build：通過。

#### 前端功能整合與驗收

- 已完成上一題、下一題切換功能。
- 未提交答案時禁止前往下一題。
- 已作答題目可返回查看，但不可修改答案。
- 切換題目時清除暫存答案及錯誤訊息。
- 已實作 useRef 非同步請求版本防護。
- 重新載入時自動定位至第一道未作答題目。
- 全部作答完成時定位至最後一題。

#### 待補驗與後續處理

- 跨測驗非同步請求版本防護實際測試。
- 零題作答時的初始位置驗收。
- Disabled 視覺樣式調整暫緩。

### API04｜正式測驗結算

- Method：POST
- Path：`/api/quizzes/attempts/:attemptId/complete`
- 身分驗證：會員 Session Cookie
- 權限：僅限測驗擁有者
- Request Body：無
- Idempotency-Key：不需要

**結算規則**

- 必須完成全部五題作答。
- 由後端依據題目 Snapshot 進行正式判分。
- 通過門檻為 80%，至少答對四題。
- 不論通過或未通過，皆保存正式成績。
- 首次通過時建立永久技能完成紀錄。
- 首次通過時增加 Progress Revision。
- 首次通過時建立 XP Outbox 事件。
- 所有結算資料異動使用同一個 Transaction。
- 已完成測驗再次結算時，回傳既有成績。
- 重複通過不得重複建立 XP 獎勵事件。
- 再次挑戰失敗不得取消永久通過紀錄。

**成功 Response：HTTP 200**

```json
{
  "success": true,
  "data": {
    "attemptId": "8e31f78b-8235-47ac-9907-72a76f0d105d",
    "skillId": "html-basics",
    "status": "completed",
    "totalCount": 5,
    "correctCount": 1,
    "passingScore": 80,
    "passed": false,
    "completedAt": "2026-12-02T12:56:20.807Z"
  }
}
```

**錯誤處理**

| HTTP Status | Error Code                  | 說明                       |
| ----------- | --------------------------- | -------------------------- |
| 400         | 依共用 validationError 格式 | attemptId 格式錯誤         |
| 401         | UNAUTHENTICATED             | 尚未登入                   |
| 403         | ORIGIN_NOT_ALLOWED          | 請求來源不合法             |
| 404         | ATTEMPT_NOT_FOUND           | 測驗不存在、非本人或已取消 |
| 409         | ATTEMPT_INCOMPLETE          | 尚未完成全部題目作答       |
| 500         | INTERNAL_ERROR              | 測驗資料異常或成績更新失敗 |

**Day 11 驗收紀錄**

- 後端核心批次測試：18/18 PASS。
- 正式成績 PostgreSQL 持久化驗證通過。
- 首次通過紀錄、Progress Revision、XP Outbox 驗證通過。
- 並行及重複結算冪等性驗證通過。
- React 正式結算與 Network 請求順序驗證通過。
- Vite Production Build 通過。

**待後續完善**

- 強制寫入失敗的 Transaction ROLLBACK 驗收。
- D Worker 實際 XP 發放驗收。

### API05｜正式測驗結果與題目解析

- Method：GET
- Path：`/api/quizzes/attempts/:attemptId/result`
- Auth：會員 Session Cookie
- 權限：僅限測驗擁有者
- Request Body：無

#### 功能說明

- 僅允許查詢已完成的測驗。
- 讀取正式成績與題目 Snapshot。
- 回傳作答結果、正確答案及題目解析。
- 重複查詢不修改測驗紀錄、技能進度及 XP Outbox。

#### Response：HTTP 200

```json
{
  "success": true,
  "data": {
    "attemptId": "UUID",
    "skillId": "html-basics",
    "skillTitle": "HTML 基礎",
    "catalogVersion": 1,
    "status": "completed",
    "totalCount": 5,
    "correctCount": 5,
    "passingScore": 80,
    "passed": true,
    "completedAt": "2026-12-03T08:00:00.000Z",
    "questions": [
      {
        "ordinal": 1,
        "prompt": "題目內容",
        "answerMode": "single",
        "choices": ["選項 A", "選項 B", "選項 C"],
        "answer": {
          "selectedChoices": [0],
          "isCorrect": true
        },
        "correctChoices": [0],
        "explanation": "整題解析",
        "choiceExplanations": ["選項 A 解析", "選項 B 解析", "選項 C 解析"]
      }
    ]
  }
}
```

> Response 為結構示意，正式回傳包含完整五題。

#### Error Response

| Status | 說明                       |
| ------ | -------------------------- |
| 400    | attemptId 格式錯誤         |
| 401    | 尚未登入                   |
| 404    | 測驗不存在、非本人或已取消 |
| 409    | 測驗尚未完成               |
| 500    | 正式結果資料異常           |

#### 前端整合

- 正式結算後自動跳轉至結果頁。
- 支援 Loading、Error 及重新載入。
- 支援正式成績、作答紀錄與題目解析。
- 支援重新挑戰及返回技能樹。
- 防止跨測驗資料混用及舊請求更新。

#### 快速驗收

啟動前後端服務、準備測試題庫並登入測試會員。

入口：`http://127.0.0.1:5173/quizs`

流程：

教學 → 開始測驗 → 五題作答 → 正式結算 → 結果與解析

目前 `/quizs` 暫時導向 `/learn/html-basics`，
供 C 模組獨立驗收使用。

#### 驗收結果

| 測試項目              | 結果       |
| --------------------- | ---------- |
| API05 後端測試        | 13/13 PASS |
| 通過及未通過 API 測試 | 18/18 PASS |
| React DOM 測試        | 18/18 PASS |
| 例外情境與補充整合    | 13/13 PASS |
| 累計                  | 62/62 PASS |

- ESLint：PASS
- Production Build：PASS
- Backend Syntax：PASS

以上為教學入口調整前的驗收結果。
原 T14 不再使用 `/quizs` 驗收缺少 ID 的情境。

#### 待後續整合

- 歷史紀錄正式串接。
- B/C 技能樹入口整合。
- C/E 教材與題庫整合。
- C/D XP Outbox 事件交接驗收。
- 重新挑戰規則確認。
- UI 樣式調整。

驗收日期：2026-12-03。

## D：XP 與遊戲資料

會員詳情中的 XP 讀取 `xp_ledger`，進度讀取 `user_skill_completions`。首次完成與 `user_progress_revisions`、首通 XP event 必須同 transaction；C 在 completion service 回傳 `newlyCompleted: true` 時呼叫 E 的 backend-only `enqueueSkillFirstPassXpEvent()`。D 從資料列讀取的事件 envelope 是 `{ eventId, userId, sourceType: \"quiz_attempt\", sourceId: attemptId, eventType: \"skill.first_pass\", payload: { skillId, attemptId, catalogVersion, completedAt } }`。它只表示「某會員首次通過某技能」；新事件的 `amount` 為 `NULL`，由 D 依規則計算並把實際金額寫入 ledger。D 以 `event_id` 和 `(source_type, source_id, event_type)` 防重，重用自然鍵但內容不同視為衝突而不是覆寫。

D worker 使用 `FOR UPDATE SKIP LOCKED` 搭配 `lease_token`／`lease_expires_at` claim 工作。確認或回報失敗必須帶當前 token；過期事件可重領，舊 worker 不能確認新 worker 的 lease。Worker 以事件 `catalogVersion` 和 `skillId` 查詢不可覆寫的 `skill_catalog_node_types` 快照，不能以現行 `skills.node_type` 代替歷史分類。`publish_skill_catalog_version()` 由 B/E 目錄發布 Migration 在同一交易中呼叫。採用最多 5 次（含首次）、60 秒 Lease、單筆批次，以及失敗退避 30／60／120／300 秒；永久錯誤立即終止，Ledger insert 和 Outbox completed 標記同一 DB transaction。

每次新 XP ledger 入帳後，worker 以同一交易重算會員累積 XP 並更新 `member_profiles.level`；門檻與前端共用 `shared/levelConfig.js`。`018_xp_member_level_sync.sql` 會將既有會員等級回填到一致狀態。

D 可使用 `GET /api/me`、`GET /api/me/xp`、`GET /api/skills`、`GET /api/progress` 和 `GET /api/progress/history` 串會員資料、已入帳 XP、目錄、完成狀態及近期測驗活動。會員端資料 API 只透過 session 查目前會員；`GET /api/progress/history` 目前只含已完成的測驗，不含 XP 入帳明細。

P2-D-05 的 `GET /api/progress/achievements` 已加入 Express/OpenAPI，依會員 session 限定資料範圍。P2-D-06 的 `GET /api/progress/dashboard` 尚未加入。XP worker 的 claim／ack／fail 仍是 backend-only，不是公開 HTTP API；會員 XP 餘額以 `xp_ledger` 加總，會員端不得使用管理員身份路由。

## 管理後端與資料責任

- E 維護 Express、PostgreSQL migrations、共用回應／驗證、session middleware、共用資料 API 與文件；progress writer 與題庫查詢服務僅供 backend module 內部呼叫。
- A 維護會員前端流程；本管理介面的 A-09/A-10 頁面使用 `admin_sid` 和 `/api/admin/members*`。
- B 維護技能樹顯示與解鎖邏輯；E 回傳目錄及已完成 ID，不替 B 計算前端節點顯示狀態。
- C 維護測驗流程及判分；E 不把測驗流程塞進題庫管理路由。
- D 維護 XP、等級、成就和儀表板業務邏輯；E 提供共用儲存及契約。

欄位或責任需變更時，先更新本文件和對應 migration，再由 A–D 的負責人同步更新 client adapter；避免前端另造欄位名稱或依賴未寫明的回應。

## P2-E-01～07 交付對照

以下以 GitHub issue 的驗收條件對照目前程式；「程式已備妥」不代表已在共用資料庫或其他模組完成端對端驗收。Issue 狀態需在驗收完成後再更新。

| Issue                            | 已交付／既有基礎                                                                                                                                                                                                                      | 完成狀態與下一個驗收點                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P2-E-01 環境與服務基礎           | Express app、環境驗證、Node 24、共用 middleware 和路由已建立；CORS 預檢包含實際支援的 HTTP 方法。                                                                                                                                     | 啟動、健康檢查、設定拒絕與 graceful shutdown 由 API 整合測試驗收。                                                                                       |
| P2-E-02 PostgreSQL 與共用 Schema | Migrations 001–012 定義身份、技能、題庫、測驗快照、進度、歷史投影、冪等、XP worker lease、管理員角色和重設碼嘗試次數；[Schema 概覽](database-schema.md)列出欄位、關聯和責任。                                                         | 使用獨立 PostgreSQL 17 測試資料庫做乾淨套用、重跑、checksum 和查詢驗收；團隊仍需確認共用 PostgreSQL major version。                                      |
| P2-E-03 會員登入與 Session       | Session 身份推導、cookie、登出、停權、六位數碼重設密碼與 `requireMember` 已實作；忘記／重設密碼畫面改用共用 API。依 A 的測試流程，新註冊直接設定 `email_verified_at` 並建立 session，不確認信箱所有權。                               | 資料庫整合測試驗證直接註冊、重設碼錯誤／過期／一次性及舊 session 失效；A review 欄位及 UI 提示。若公開上線或存放真實會員資料，需恢復信箱驗證或等效保護。 |
| P2-E-04 技能目錄與進度           | `skillId` 為 B×C 已確認的標準 ID；skills/progress 共用目錄版本計算；內部 completion service 驗證通過測驗、冪等寫入並只在首次完成增加 revision。                                                                                       | 使用 PostgreSQL 驗證目錄與進度一致、首次／重複完成及無效 attempt；正式技能資料由 B 提供。                                                                |
| P2-E-05 題庫資料與維護           | 管理員 CRUD 保持受管理員 session 保護；E backend-only service 可查正式題目與正解，並提供不含題目／答案的會員可用性 API；新增題目索引 DB constraints 和每技能題庫覆蓋檢查。測驗建立 route 已使用共用 availability service 並掛入 app。 | 正式內容與正式技能清單仍待 B/C 提供；此整合分支的共用 app DB 驗收仍待執行。                                                                              |
| P2-E-06 回應格式與驗證           | Success/error envelope、`error.fields`、request ID、狀態碼與前端 API client 統一；補上 `PUT` preflight。                                                                                                                              | 測試驗證欄位錯誤、無效 JSON、CORS、認證錯誤與資料庫錯誤均遵守契約。                                                                                      |
| P2-E-07 跨模組整合與 API 測試    | 已建立獨立 test database runner；在隔離 PostgreSQL `skill_tree_test` 執行 `npm run test:api`，migrations 001–012 乾淨套用並成功重跑，33 項 API／session／profile／progress／question bank／admin 整合測試全數通過。                   | E 自有 API 與資料庫整合已驗收；B/C/D 真實服務尚未全部接入同一 app，因此端對端串接和組員驗收仍待完成。                                                    |

## 後續功能想法收件清單

使用者在實作期間提出的新功能先記在這裡，再決定是否納入本版契約。每筆記錄補上受影響模組、API／資料表、依賴及可驗收條件；尚未確認的想法不當作已核定需求。

| ID  | 提出日期 | 功能想法 | 影響範圍 | 驗收條件 | 決策狀態 |
| --- | -------- | -------- | -------- | -------- | -------- |
| —   | —        | 等待新增 | —        | —        | 尚無項目 |

新想法依提出順序編號為 `FEAT-001`、`FEAT-002`……；先記原意，再補技術影響與驗收條件，不自行把建議改寫成已核定規格。
