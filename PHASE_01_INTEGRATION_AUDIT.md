# Skill Tree｜Phase 01 核心功能整合驗收

2026-12-15（台北） · feature/dashboard · e027a9e · Windows / PowerShell / Node v24.23.0

## 1. 執行摘要

**NO-GO。** 目前無法完成第一次測驗。唯讀實測本機 PostgreSQL skill_tree_test 只套用 001–016，questions 共 0 列。H01 無未完成先修，資格服務仍明確回覆 INSUFFICIENT_QUESTIONS（0/5）。因此無法以此環境證明首通、XP、解鎖與重新登入的一致性。此判定限本輪驗收，無證據顯示正式庫也缺題。

前端 67、後端 54 項測試通過，Lint、建置成功。實際 Express API 傳回 132 個課綱節點的結構化教材及 1 個額外節點。V2.3 檔案有 681 題，匯入與登入後讀寫仍待驗。未改業務、資料、環境檔或 Git 歷史。

|優先級|確認缺陷或環境缺口|潛在風險|
|---|---:|---:|
|P0|1（測試環境）|0|
|P1|1（測試資料）|0|
|P2|1|1|
|P3|1|0|

未驗證事項另列，不視為已發生的缺陷。建議先取得與 HEAD 同版的隔離庫，再決定清理範圍。

## 2. 專案架構及模組責任

React + Vite + BrowserRouter → 同源 /api → Express 5 → pg / PostgreSQL。獨立 Node worker 輪詢 DB。無 Prisma。以下路徑相對於 repo，後端 routes、services、lib 均位於 backend/src，前端 page、前端 services 位於 src。

|模組|實際責任與邊界|
|---|---|
|A|會員註冊、登入、Google、角色建立與個資。memberAuth.js 呼叫 routes/auth.js，使用伺服器 session。|
|B|skill-map、技能分類、先修及完成狀態展示。讀 skills.js 和 progress.js，依完成集合計算可學節點。|
|C|QuizTutorialModal、測驗、結果頁。quizzes.js 建立快照、作答、判分，透過 progress-service.js 寫永久完成。|
|D|xp-worker.js、achievement-service.js、Dashboard。以帳本加總、歷史及技能完成紀錄呈現。|
|E|共用 API、資料庫、後台會員／題庫／管理員。app.js:28–57 掛載 middleware 與路由，管理員與會員 session 分離。|

## 3. 各項檢查結果

|檢查項目|驗收狀態|驗證方式|證據|問題說明|
|---|---|---|---|---|
|1 正式 API 與 Mock|PARTIAL|程式追蹤、HTTP|src/services/api.js:15–44、app.js:50–55|核心路由有實作，未完成登入後全契約驗證|
|2 跨模組資料|PARTIAL|SQL、程式、測試|schema_migrations、progress.js:98–128|測試庫少三版，額外節點未對齊|
|3 題目映射|PARTIAL|檔案測試、唯讀查詢|question-bank-v2.3.test.js:16–55|檔案符合課綱，庫內無樣本可查正解|
|4 數量與抽題|FAIL|DB、資格服務、單測|question-bank.js:22–38、45–105|全部低於門檻|
|5 教材|PARTIAL|GET、內容檢核、連結 GET|skills.js:99–128、materials.js:68|額外節點缺教材，1 個 404，畫面未驗|
|6 核心流程|FAIL|實際讀取＋靜態追蹤|H01 資格結果、quizzes.js:137–200|已證明無題可開考，未登入操作|
|7 XP / Outbox|PARTIAL|單測、交易追蹤|xp-worker.js:24–289|真實 DB 併發、復原未驗|
|8 部署|PARTIAL|建置、設定檢視|vite.config.js:4–24、runtime-config.js:30–87|外部平台與正式環境未驗|

### 3.1 API、資料來源與錯誤處理

- apiRequest 使用 /api + path、credentials include、JSON、204 空回應及 success/data。失敗丟 ApiRequestError（status/code/requestId/fields），非 JSON 為 INVALID_RESPONSE。fetch 連線例外直接往上傳。未在追蹤的核心路徑發現以假 XP、假完成或假題目取代失敗回應。未逐畫面注入斷線。
- A 的 POST /auth/register、/auth/login、/auth/google 與 PATCH /me/profile 對到 auth.js:66、124、223、448。註冊建立 session 後回 201、nextStep，歡迎信失敗另記錄。後端 POST /auth/verify-email、/auth/change-password（193、386）未找到正式前端呼叫，是否要開放待確認。前者不在現行註冊成功路徑。
- B/C 的 GET /skills、GET /skills/:skillId/quiz-availability 和測驗五個入口見第 4 節。QuizTutorialModal.jsx:20–42、136–148 顯示不足或錯誤且停用開考。D 的 achievementService.js、memberXpService.js、skillProgress.js 和 RecentActivity.jsx 使用會員 API。E 的 src/services/adminQuestions.js:3–34 對應 admin-questions.js:166–351，summary/options/list/detail GET、新增 POST、編輯 PUT、刪除 DELETE。管理員寫入及權限矩陣未操作。
- 分類教材為 src/page/learning-materials/materials.js 靜態編輯內容，LearningMaterialsPage.jsx:67–101 另外載入目錄，錯誤進 error。節點教材由後端組合。登入標語、跨分頁訊號、測試 fixture 不作會員資料來源。未發現核心前端呼叫無對應 handler。另有未見掛載的 page/member/notification/HandleSendNotification.jsx:1，引用相對位置與 src/services/notificationService.js 不符，該外部 POST 也不在建置 CSP 允許清單。未發送通知，列為未啟用範例，未計正式缺陷。

### 3.2 契約與約束

|資料|實作對照與界線|狀態|
|---|---|---|
|身分|users.id BIGINT，從 request.member.id 取用，事件 userId 為正整數字串。合成 0 被拒絕。初始 nickname/avatarId 可 null，onboardingCompleted=false。|PARTIAL|
|技能|skillId 對 skills.id 字串，categoryId、unitId、nodeType 各自獨立。GET /skills 回 catalogVersion=2，與題庫版本分開。|PASS（目錄讀取）|
|題目|DB questionId 轉文字，V2.3 的 H01-Q001 等為 question_bank_code。attemptId UUID、ordinal 定位單題，selectedChoices 索引陣列，與快照 correctChoices 配對。未作答與完成後判分分支未跑。|PARTIAL|
|進度與時間|passed 布林與永久完成分離。revision 為文字，缺列回 '0'，completedSkillIds 為啟用技能陣列。首通 completedAt 必填並 toISOString，RecentActivity.jsx:16–25 驗日期再排序。時區、分頁邊界未聯測。|PARTIAL|
|XP 與等級|事件 eventId UUID，來源 attemptId，未入帳金額可空。xp-service.js:2–27 回 totalXp 十進位字串，空帳本 '0'。前端 memberXpService.js:6–17 用 BigInt 驗安全範圍才轉 Number，非法值報錯。|PARTIAL|
|成就|016_d05_achievements.sql 定義 achievements / member_achievements，完成與入帳兩條路徑評估。GET /progress/achievements 經 requireMember。已取得時間及未解鎖空值未用真會員核對。|PARTIAL|

### 3.3 XP 一致性與異常情境

1. quizzes.js:610–817 在同一交易鎖會員及 attempt，已完成走重送分支，否則用快照計算。未達 80% 不進 completion。progress-service.js:45–100 再驗人、技能、通過狀態，以 (user_id,skill_id) ON CONFLICT DO NOTHING 的 rowCount 判首通，才更新 revision、成就與啟動後續事件。重考通過應保留歷史、不再給 XP。
2. xp-outbox.js:8–43 反查首通、鎖定資料、組 skillId/attemptId/catalogVersion/completedAt。quiz_attempt + attemptId + skill.first_pass 自然鍵與 event_id、ledger.event_id 約束見 002_learning_and_progress.sql:83–106。自然鍵只保護同 attempt，跨 attempt 靠永久完成列。
3. xp-worker.js:7–80、144–226 每批 1、SKIP LOCKED、租約 60 秒。檢查 token、到期與版本快照，lesson / unit-challenge / final-challenge 給 100 / 150 / 200（lib/xp-rewards.js）。鎖 profile，插 ledger，衝突再比 user、amount、reason。SUM 後以 shared/levelConfig.js 的 0/50/120/220/350 算等級 1–5，授予成就，最後以有效租約更新 completed。無獨立 XP 累積欄先寫的窗口。
4. xp-worker.js:229–289 失敗另按 token 回報，pending 延遲 30/60/120/300 秒，永久錯或第 5 次轉 failed。輪詢不依賴通知，過期 processing 可再 claim 或終止。workers/xp-worker-process.js:56–112 記批次、錯誤與關閉。終態須人工查 last_error_code、核帳及核准補救，本輪未驗重放工具。

|情境|證據與界線|狀態|
|---|---|---|
|金額表、claim、過期 token、ledger 或 ACK 失敗 rollback、重試上限、停止等待|xp-worker.test.js、xp-worker-process.test.js 使用替身驗呼叫及順序|PASS（單元）|
|未通過、同技能重考、同事件重送、快速結算|以上條件與唯一鍵已追蹤，無真實交易結果|PARTIAL|
|首通到帳、等級成就與儀表板重讀、多 worker 同會員並行|xp-worker.integration.test.js:211–323、394–499 有案例，未執行|BLOCKED|
|斷線、遺失通知、進程中斷、重啟、補償|輪詢和 lease 有實作，未強制中斷或驗證 DB 最終狀態|BLOCKED|

### 3.4 部署準備

前端 npm run build 可完成。後端 Node 直接 npm --prefix backend start，另起 npm --prefix backend run worker:xp。Vite 的 127.0.0.1:3000 僅供開發代理。正式須同源代理 /api，保留 Origin 與 Cookie，其他前端深層路由 fallback 到 index.html（src/main.jsx:9）。CSP connect-src 限 self 和 Google GSI。未見已驗證的正式網域、SPA rewrite 或 worker 常駐證據。

runtime-config.js:30–87 要求 production HTTPS APP_ORIGINS、DATABASE_SSL=true 與秘密值長度，db/pool.js:10–16 驗伺服器憑證。app.js:30–33 套 CORS、限流、同源檢查。cookies.js:15–19 和 session-service.js:6–63 使用 HttpOnly、SameSite=Lax、production Secure、sid/admin_sid 與雜湊 token。GoogleButton 使用 GSI credential 送後端，未見此流程依賴自訂 redirect callback。Git 追蹤的 env 檔僅兩份 example，未做全歷史秘密掃描。README、docs/backend-onboarding.md 與 backend/deploy/grant-runtime-role.sql 可作起點，仍需站台實際部署、回復與告警紀錄。

## 4. 跨模組資料流

A 經 E 共用 session 識別會員。B 讀先修和完成集合，C 負責寫完成。解鎖與歷史隨結算提交生效，先於 D 非同步入帳。D 的技能進度採 B 的目錄與完成集合，XP 另取帳本。成就分完成時與發獎時評估。

下表省略 /api，Q = /quizzes/attempts，T = Q/:attemptId。檔名與行號指 Express handler，內部工作沿用觸發入口。「靜態」僅代表已追蹤程式。

|步驟／模組|前端入口|方法及路徑|後端處理|表或 view|預期|實際與狀態|
|---|---|---|---|---|---|---|
|1 A/E 註冊登入|RegisterPage / LoginPage|POST /auth/register 或 /auth/login|auth.js:66、223|users、member_profiles、member_sessions|建立 sid|GET /me 未登入 401，未建 session，BLOCKED|
|2 A 引導|CharacterCreatePage|PATCH /me/profile|auth.js:448|member_profiles|存 username、avatarId 並導向學習|靜態對應 nickname、avatar_id，PARTIAL|
|3 B 技能樹|CatalogSkillMap|GET /skills|skills.js:36|skill_categories、skill_units、skills|取得目錄|HTTP 200，133 節點含額外一筆，PARTIAL|
|4 B/C 選節點|QuizTutorialModal|GET /skills/H01/quiz-availability|skills.js:17、getQuizAvailability|skill_prerequisites、user_skill_completions、questions|確認先修與題數|匿名 401，服務直測先修空，PARTIAL|
|5 B/C 教材|QuizTutorialPage|GET /skills|buildTutorial|skills + JS 教材|可閱讀節點教材|132 筆結構通過，未看畫面，PARTIAL|
|6 C 開考|QuizTutorialModal|POST Q，skillId + Idempotency-Key|quizzes.js:23–214|questions、quiz_attempts|建 attempt|資格直測 0/5，FAIL。未送 POST，靜態預期 409|
|7 C 取題|測驗頁 getQuizAttempt|GET T|quizzes.js:197、291|quiz_attempt_questions|5 題快照|無 attempt，BLOCKED|
|8 C 作答|submitQuizAnswer|POST T/answers|quizzes.js:428|quiz_attempt_questions|保存 ordinal、selectedChoices|未寫，BLOCKED|
|9 C 判分|結算操作|POST T/complete|quizzes.js:592–780|quiz_attempts、quiz_attempt_questions|4/5 通過|靜態門檻已對，實測 BLOCKED|
|10 C/E 首通|同結算|POST T/complete|recordSkillCompletion|user_skill_completions|僅首筆新增|BLOCKED|
|11 C/D 事件|同結算|同上|enqueueSkillFirstPassXpEvent|xp_outbox|同交易一事件|BLOCKED|
|12 D 消費|背景 worker|內部輪詢|claimXpOutboxEvents|xp_outbox、skill_catalog_node_types|取得租約與分類|替身測試，PARTIAL|
|13 D XP|結果頁|GET T/result、GET /me/xp|xp-worker.js:179–198、getMemberXpTotal|xp_ledger|唯一入帳|匿名 401，真實入帳 BLOCKED|
|14 D 等級|LevelOverview|GET /me/xp|getMemberLevel|member_profiles、xp_ledger|與前端門檻一致|等級單測，PARTIAL|
|15 B/C 解鎖|QuizResultPage|POST T/complete|readNewlyUnlockedSkills|skill_prerequisites、user_skill_completions|所有先修滿足才解鎖|靜態，PARTIAL|
|16 C/D 歷史|RecentActivity|GET /progress/history|progress.js:130|user_learning_activity_history|依完成時間列出|匿名 401，會員 BLOCKED|
|17 B/D 進度|SkillProgress|GET /skills、/progress|progress.js:98、loadSkillProgress|user_progress_revisions、user_skill_completions|分類完成比例|匿名 401，計算單測 PARTIAL|
|18 D 成就|AchievementList|GET /progress/achievements|grantEligibleAchievements、progress.js:89|achievements、member_achievements|符合門檻只授一次|匿名 401，會員 BLOCKED|
|19 D 儀表板|Dashboard|上述四類讀取|auth.js:439、progress.js|帳本、歷史、完成、成就|顯示最新值|資料服務單測，頁面 PARTIAL|
|20 A/D 持久性|重整或重新登入|GET /me 再讀儀表板|auth.js:435、requireMember|member_sessions 與上述表|資料仍一致|無已登入樣本，BLOCKED|

## 5. 題庫及教材統計

**口徑**　唯讀 DB questions 全表 0，孤立列 0。HTTP GET /api/skills 每筆 availableQuestionCount 也是 0。課綱 132 節點合計最低 660、缺 660。若含測試庫額外啟用節點，最低 665、缺 665。正式庫數量 BLOCKED。下表「合計」指跨難度，實際初、中、高各 0，沒有各難度最低配額。V2.3 檔欄以初／中／高列出候選量，不能抵扣 DB 缺口。

- 單階段，依 skillId、啟用、已發布、未刪、非 demo、single、3 個非空選項與解析、合法單一正解索引及非空題幹和整題解析篩選。quizzes.js:151–200、lib/quiz-utils.js:1–24 採 Fisher–Yates 後取 5，不分難度。單場不同列不重取，DB 另有 (attempt_id,question_id) 唯一鍵。不同 ID 同題幹仍可能重複。跨場可重抽，只有 5 題時題組固定。先修不足 403，題少 409。
- docs/question-bank/bank-v2.3.json 共 681 題，初 646、中 24、高 11。去前後空白題幹 681 種。測試對照 013 節點、唯一 ID、選項、解析及答案索引，H01–H07 各 8，另外 125 節點各 5。未獨立逐題審定語意正解、分類及難度。017 寫題、019:700–735 更新或補入並檢查 681 個編碼；未實際執行。
- 教材欄 PASS 僅指 API 回傳 skillId 匹配、標題非空且 isTutorialReady 成立。132 個課綱節點的第一段概念互異（含額外節點空值共 133 種）。tutorials.js:317–378 依 ID、概念、範例組合，無獨立教材匯入表。QuizTutorialModal.jsx:99–133 以文字及 pre/code 呈現，非 Markdown 或任意 HTML 渲染，該解析要求 NOT APPLICABLE。未驗瀏覽器排版、示例執行及圖片載入。
- 分類頁另檢查 HTML 4、CSS 6、JavaScript 6、React 6、Git 4 單元，26 筆 overview、points、example、practice、check 和來源鍵齊全，各分類內 overview 無重複。LearningMaterialsPage.jsx:16、161 的錨點同用 unit.id，未逐一點擊。外部 GET 見 F03。

|技能節點|難度|現有有效題數|最低需求題數|缺少題數|題庫驗收結果|V2.3 檔初/中/高|教材結構|
|---|---|---:|---:|---:|---|---|---|
|H01|合計|0|5|5|FAIL|3/3/2|PASS|
|H02|合計|0|5|5|FAIL|3/4/1|PASS|
|H03|合計|0|5|5|FAIL|3/4/1|PASS|
|H04|合計|0|5|5|FAIL|3/3/2|PASS|
|H05|合計|0|5|5|FAIL|3/4/1|PASS|
|H06|合計|0|5|5|FAIL|3/3/2|PASS|
|H07|合計|0|5|5|FAIL|3/3/2|PASS|
|H08|合計|0|5|5|FAIL|5/0/0|PASS|
|H09|合計|0|5|5|FAIL|5/0/0|PASS|
|H10|合計|0|5|5|FAIL|5/0/0|PASS|
|H11|合計|0|5|5|FAIL|5/0/0|PASS|
|H12|合計|0|5|5|FAIL|5/0/0|PASS|
|H13|合計|0|5|5|FAIL|5/0/0|PASS|
|H14|合計|0|5|5|FAIL|5/0/0|PASS|
|H15|合計|0|5|5|FAIL|5/0/0|PASS|
|H16|合計|0|5|5|FAIL|5/0/0|PASS|
|H17|合計|0|5|5|FAIL|5/0/0|PASS|
|H18|合計|0|5|5|FAIL|5/0/0|PASS|
|H19|合計|0|5|5|FAIL|5/0/0|PASS|
|H20|合計|0|5|5|FAIL|5/0/0|PASS|
|C01|合計|0|5|5|FAIL|5/0/0|PASS|
|C02|合計|0|5|5|FAIL|5/0/0|PASS|
|C03|合計|0|5|5|FAIL|5/0/0|PASS|
|C04|合計|0|5|5|FAIL|5/0/0|PASS|
|C05|合計|0|5|5|FAIL|5/0/0|PASS|
|C06|合計|0|5|5|FAIL|5/0/0|PASS|
|C07|合計|0|5|5|FAIL|5/0/0|PASS|
|C08|合計|0|5|5|FAIL|5/0/0|PASS|
|C09|合計|0|5|5|FAIL|5/0/0|PASS|
|C10|合計|0|5|5|FAIL|5/0/0|PASS|
|C11|合計|0|5|5|FAIL|5/0/0|PASS|
|C12|合計|0|5|5|FAIL|5/0/0|PASS|
|C13|合計|0|5|5|FAIL|5/0/0|PASS|
|C14|合計|0|5|5|FAIL|5/0/0|PASS|
|C15|合計|0|5|5|FAIL|5/0/0|PASS|
|C16|合計|0|5|5|FAIL|5/0/0|PASS|
|C17|合計|0|5|5|FAIL|5/0/0|PASS|
|C18|合計|0|5|5|FAIL|5/0/0|PASS|
|C19|合計|0|5|5|FAIL|5/0/0|PASS|
|C20|合計|0|5|5|FAIL|5/0/0|PASS|
|C21|合計|0|5|5|FAIL|5/0/0|PASS|
|C22|合計|0|5|5|FAIL|5/0/0|PASS|
|C23|合計|0|5|5|FAIL|5/0/0|PASS|
|C24|合計|0|5|5|FAIL|5/0/0|PASS|
|C25|合計|0|5|5|FAIL|5/0/0|PASS|
|C26|合計|0|5|5|FAIL|5/0/0|PASS|
|C27|合計|0|5|5|FAIL|5/0/0|PASS|
|C28|合計|0|5|5|FAIL|5/0/0|PASS|
|J01|合計|0|5|5|FAIL|5/0/0|PASS|
|J02|合計|0|5|5|FAIL|5/0/0|PASS|
|J03|合計|0|5|5|FAIL|5/0/0|PASS|
|J04|合計|0|5|5|FAIL|5/0/0|PASS|
|J05|合計|0|5|5|FAIL|5/0/0|PASS|
|J06|合計|0|5|5|FAIL|5/0/0|PASS|
|J07|合計|0|5|5|FAIL|5/0/0|PASS|
|J08|合計|0|5|5|FAIL|5/0/0|PASS|
|J09|合計|0|5|5|FAIL|5/0/0|PASS|
|J10|合計|0|5|5|FAIL|5/0/0|PASS|
|J11|合計|0|5|5|FAIL|5/0/0|PASS|
|J12|合計|0|5|5|FAIL|5/0/0|PASS|
|J13|合計|0|5|5|FAIL|5/0/0|PASS|
|J14|合計|0|5|5|FAIL|5/0/0|PASS|
|J15|合計|0|5|5|FAIL|5/0/0|PASS|
|J16|合計|0|5|5|FAIL|5/0/0|PASS|
|J17|合計|0|5|5|FAIL|5/0/0|PASS|
|J18|合計|0|5|5|FAIL|5/0/0|PASS|
|J19|合計|0|5|5|FAIL|5/0/0|PASS|
|J20|合計|0|5|5|FAIL|5/0/0|PASS|
|J21|合計|0|5|5|FAIL|5/0/0|PASS|
|J22|合計|0|5|5|FAIL|5/0/0|PASS|
|J23|合計|0|5|5|FAIL|5/0/0|PASS|
|J24|合計|0|5|5|FAIL|5/0/0|PASS|
|J25|合計|0|5|5|FAIL|5/0/0|PASS|
|J26|合計|0|5|5|FAIL|5/0/0|PASS|
|J27|合計|0|5|5|FAIL|5/0/0|PASS|
|J28|合計|0|5|5|FAIL|5/0/0|PASS|
|J29|合計|0|5|5|FAIL|5/0/0|PASS|
|J30|合計|0|5|5|FAIL|5/0/0|PASS|
|J31|合計|0|5|5|FAIL|5/0/0|PASS|
|J32|合計|0|5|5|FAIL|5/0/0|PASS|
|J33|合計|0|5|5|FAIL|5/0/0|PASS|
|J34|合計|0|5|5|FAIL|5/0/0|PASS|
|J35|合計|0|5|5|FAIL|5/0/0|PASS|
|J36|合計|0|5|5|FAIL|5/0/0|PASS|
|R01|合計|0|5|5|FAIL|5/0/0|PASS|
|R02|合計|0|5|5|FAIL|5/0/0|PASS|
|R03|合計|0|5|5|FAIL|5/0/0|PASS|
|R04|合計|0|5|5|FAIL|5/0/0|PASS|
|R05|合計|0|5|5|FAIL|5/0/0|PASS|
|R06|合計|0|5|5|FAIL|5/0/0|PASS|
|R07|合計|0|5|5|FAIL|5/0/0|PASS|
|R08|合計|0|5|5|FAIL|5/0/0|PASS|
|R09|合計|0|5|5|FAIL|5/0/0|PASS|
|R10|合計|0|5|5|FAIL|5/0/0|PASS|
|R11|合計|0|5|5|FAIL|5/0/0|PASS|
|R12|合計|0|5|5|FAIL|5/0/0|PASS|
|R13|合計|0|5|5|FAIL|5/0/0|PASS|
|R14|合計|0|5|5|FAIL|5/0/0|PASS|
|R15|合計|0|5|5|FAIL|5/0/0|PASS|
|R16|合計|0|5|5|FAIL|5/0/0|PASS|
|R17|合計|0|5|5|FAIL|5/0/0|PASS|
|R18|合計|0|5|5|FAIL|5/0/0|PASS|
|R19|合計|0|5|5|FAIL|5/0/0|PASS|
|R20|合計|0|5|5|FAIL|5/0/0|PASS|
|R21|合計|0|5|5|FAIL|5/0/0|PASS|
|R22|合計|0|5|5|FAIL|5/0/0|PASS|
|R23|合計|0|5|5|FAIL|5/0/0|PASS|
|R24|合計|0|5|5|FAIL|5/0/0|PASS|
|R25|合計|0|5|5|FAIL|5/0/0|PASS|
|R26|合計|0|5|5|FAIL|5/0/0|PASS|
|R27|合計|0|5|5|FAIL|5/0/0|PASS|
|R28|合計|0|5|5|FAIL|5/0/0|PASS|
|G01|合計|0|5|5|FAIL|5/0/0|PASS|
|G02|合計|0|5|5|FAIL|5/0/0|PASS|
|G03|合計|0|5|5|FAIL|5/0/0|PASS|
|G04|合計|0|5|5|FAIL|5/0/0|PASS|
|G05|合計|0|5|5|FAIL|5/0/0|PASS|
|G06|合計|0|5|5|FAIL|5/0/0|PASS|
|G07|合計|0|5|5|FAIL|5/0/0|PASS|
|G08|合計|0|5|5|FAIL|5/0/0|PASS|
|G09|合計|0|5|5|FAIL|5/0/0|PASS|
|G10|合計|0|5|5|FAIL|5/0/0|PASS|
|G11|合計|0|5|5|FAIL|5/0/0|PASS|
|G12|合計|0|5|5|FAIL|5/0/0|PASS|
|G13|合計|0|5|5|FAIL|5/0/0|PASS|
|G14|合計|0|5|5|FAIL|5/0/0|PASS|
|G15|合計|0|5|5|FAIL|5/0/0|PASS|
|G16|合計|0|5|5|FAIL|5/0/0|PASS|
|G17|合計|0|5|5|FAIL|5/0/0|PASS|
|G18|合計|0|5|5|FAIL|5/0/0|PASS|
|G19|合計|0|5|5|FAIL|5/0/0|PASS|
|G20|合計|0|5|5|FAIL|5/0/0|PASS|
|it-26b50f3a51b0466e|合計|0|5|5|FAIL|未收錄|FAIL|

## 6. 問題清單

|問題 ID|優先級|所屬模組|問題描述|檔案及行數|影響範圍|建議修正方式|
|---|---|---|---|---|---|---|
|F01|P0|E/C/D|已確認測試庫停在 016，無題開考|backend/migrations/017_question_bank_v2_2.sql:10、018_xp_member_level_sync.sql:1–14、019_question_bank_v2_3_review.sql:700–735，routes/quizzes.js:188–200|核心驗收全線|由庫管理者準備同版隔離庫|
|F02|P1|B/C/E|測試目錄多一個無教材節點|routes/skills.js:72–82、109–125，data/tutorials.js:317–320|目錄、完成率分母及全節點覆蓋|查明測試資料來源及生命週期|
|F03|P2|B|CSS 來源失效|src/page/learning-materials/materials.js:68、119|第 6 單元參考資料|確認可用的 MDN 正式網址|
|F04|P2|C/E|風險，通用題數 ready 可被誤用為可開考|services/question-bank.js:139–149、backend/scripts/question-coverage.js:10–29|驗收自動化|分開判斷 C 合格數|
|F05|P3|D/E|文件仍稱等級未定|README.md:92、130，shared/levelConfig.js:1–7，lib/member-level.js:6–22|部署與交接|確認規則核准狀態後對齊說明|

### 重現、預期與複驗

- **F01**　查 schema_migrations 依 name 排序，再查 questions 總數和 H01 資格。預期同版且至少 5 題，實得 16 版、0 題、available=false。019 的 question_bank_code、source_refs、authorship 皆不存在。已套用檔 checksum 全符。缺版可解釋資料缺口，未查到未升版的操作原因。複驗應在乾淨隔離環境比對 019、各節點合格數、開考與完整首通，不可只看 migration 紀錄。
- **F02**　GET /api/skills 搜尋 it-26b50f3a51b0466e。預期驗收課綱 132 節點，實得額外啟用 ID，無對應概念或範例可組出合格教材。疑似測試殘留，未確認建立者。以課綱和 API 集合差、教材 readiness、分類分母重驗，不自行刪資料。
- **F03**　GET [原始連結](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/%3Afocus-visible) 預期 2xx，跟隨轉址後 404。僅確認此 URL 回應，未判定站方原因。複驗須從單元點擊且確認內容確為 :focus-visible。
- **F04**　實際以注入查詢結果 publishedQuestionCount=5、cQuizEligibleQuestionCount=0 呼叫 getPublishedQuestionCoverage，得到 meetsCQuizMinimum=false、ready=true。原因是 every 僅看 meetsMinimum。通用統計符合自身口徑，若拿成功碼保證 C 可開考會誤判。建議增加獨立門檻，回歸 5/0、5/4、5/5 及空目錄。
- **F05**　比對 README、docs/database-schema.md「尚待模組確認」、018 及共用門檻。實作已有五級計算，文件仍描述待定。需確認屬於待核准或舊說明，複驗 49/50、119/120、219/220、349/350 及前後端一致性。

## 7. 測試執行結果

先讀 AGENTS.md、README、docs/api-contract.md、database-schema.md、quiz-api-integration.md、登入與註冊測試文件、題庫計畫及兩份 package.json。此為全庫稽核，Spectra Review 的單一 change 差異流程不適用。預設 Node shim 找不到 v24.x.x，僅在子程序 PATH 前置已安裝的 v24.23.0。建置指定唯一 TEMP 子目錄，保留原 dist。

|實際命令或檢查|通過|失敗|略過|狀態|
|---|---:|---:|---:|---|
|node --test "src/**/*.test.js"|67|0|0|PASS|
|backend 下 NODE_ENV=test、DATABASE_URL 指不可用的 localhost:1/disabled_test，執行 node --test --test-concurrency=1 (Get-ChildItem test/*.test.js -Exclude '*integration*','server.lifecycle*').FullName|54|0|0|PASS|
|npm.cmd run lint|1|0|0|PASS|
|npm.cmd run build -- --outDir "$env:TEMP/skill-audit-$([guid]::NewGuid())"|1|0|0|PASS|
|唯讀 Express HTTP，GET /api/skills 200，/api 下 me、progress、progress/history、progress/achievements、me/xp、skills/H01/quiz-availability 均匿名 401|7|0|0|PASS（僅狀態碼）|
|兩份教材程式中明列 url 的 66 個唯一 HTTPS 連結，GET 跟隨轉址|65|1|0|FAIL|
|已登錄 SQL SHA-256 比對|16|0|0|PASS（僅已登錄）|
|Schema 對 HEAD|—|—|—|FAIL，缺 017–019|
|npm run test:api、已登入 API、瀏覽器 E2E|—|—|—|BLOCKED|
|獨立 typecheck、backend build、Prisma validate|—|—|—|NOT APPLICABLE，JS 專案未提供這些流程|

**重現唯讀探針**　以 backend 為 cwd，執行 node --input-type=module -e 的行內查詢。載入 dotenv，核對 TEST_DATABASE_URL 為 loopback /skill_tree_test 且與 /skill_tree_dev 不同，單一程序 DATABASE_URL 指測試庫，PGOPTIONS 設 -c default_transaction_read_only=on，SHOW transaction_read_only 確認 on 才讀取。首次沙箱 ETIMEDOUT，獲准後重試成功。主要查詢如下。

~~~sql
SELECT name, checksum FROM schema_migrations ORDER BY name;
SELECT count(*) AS n, count(*) FILTER (WHERE s.id IS NULL) AS orphan
FROM questions q LEFT JOIN skills s ON s.id=q.skill_id;
SELECT column_name FROM information_schema.columns
WHERE table_name='questions' AND column_name IN ('question_bank_code','source_refs','authorship');
~~~

另套用 C_QUIZ_QUESTION_FILTER，將 GET /api/skills 各列與合格題依 skillId 比對。使用 app.listen(0,'127.0.0.1')，請求後關閉。getQuizAvailability 的 userId='0' 被輸入檢查拒絕，改用正整數合成 ID 9223372036854775807，H01 缺 5 題。此為服務直呼，未取得會員權限。外部網站只檢查可達性。

**未執行不計入略過**　scripts/test-api.js 會跑兩次 migrate，api.integration.test.js:410–414 等有刪除 fixture 和移除觸發器操作。依本次禁止破壞性指令及唯讀稽核範圍未跑整套；五份 integration 與需連接 DB 的 server.lifecycle 皆排除。未執行 seed、QA fixture、正式庫、OAuth、SMTP 或外部通知。未提供完整瀏覽器 E2E script，未執行視覺、重整、跨分頁真實 session 和負載測試。

## 8. 人工確認清單

- [ ] DB 管理者提供已核准隔離庫、019 及校驗記錄、備份復原演練、runtime / migration 分權、TLS 與連線額度。正式匯入須由有權者另附逐節點報表。
- [ ] 教材與題庫負責人確認 132 節點範圍、額外 ID、難度和答案語意，確認分類教材與節點教材的更新責任。
- [ ] 持有網域、DNS、憑證、前端平台權限的人員確認 HTTPS、SPA 深連結、/api 代理與 CSP。
- [ ] 後端與秘密管理者確認 NODE_ENV、APP_ORIGINS、DB URL、session 設定、SMTP 寄件、限流、日誌遮罩、worker 常駐重啟及 failed 告警與補償權限。
- [ ] Google Console 管理者核對前後端 Client ID、授權 JavaScript origins，以及若另啟 redirect 模式所需 URI。用受控帳號實測登入、登出及權限隔離。
- [ ] QA 在可寫且獲准的拋棄式環境跑完整 API 和瀏覽器流程，保留 attemptId、eventId、帳本及畫面證據。正式平台及上述管理權限本輪皆無法驗證。

## 9. Phase 01 最終驗收

|驗收標準|驗收狀態|證據及說明|
|---|---|---|
|所有核心功能皆已完成串接|PARTIAL|有完整程式入口，未證明登入至重讀|
|題庫及教材已正式匯入|BLOCKED|正式庫未操作。測試庫題庫 FAIL，課綱教材由程式提供|
|跨模組資料可以正常交換|PARTIAL|目錄可讀，C → D 真實入帳未驗|
|沒有阻礙後續測試的重大問題|FAIL|F01 使開考及其下游驗收中斷|

## 10. 後續處理建議

|階段|處理事項|
|---|---|
|進 Phase 02 前必須修正|先處理 F01、F02。復測未通過、4/5 首通、重考、同鍵重送、多人與同人併發、worker 重啟和交易回滾。核對每次首通僅一列 ledger、總和與等級一致、解鎖、成就及登入後保存。|
|Phase 02|處理 F03–F05，盤點未掛載通知範例、未使用 API，保留產品決策紀錄。|
|Phase 04|若為部署階段，完成 DNS、TLS、正式反代、OAuth、SMTP、告警與復原演練。|
|非必要優化|增加只有 5 題節點的題組變化、定期連結檢查。|
|需要人工確認|依第 8 節取得資料、權限及複驗紀錄。|

## 11. 最終結論

**NO-GO**。本機驗收環境已確認缺題，無法證明首通後跨模組資料一致。解除條件為同版隔離庫、課綱與教材對齊、每節點至少 5 題可抽，以及完整會員與 XP 異常情境複驗通過。正式匯入另需管理者證據。
