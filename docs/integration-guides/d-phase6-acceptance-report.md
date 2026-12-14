# Phase 6 整體驗收報告

日期：2026-12-05
分支：`feature/dashboard`
HEAD：`e1add4d`
結果：**部分通過；有阻塞項目待修正**

> D-05 更新：D/E 已接受問卷選項；migration 016 已套用至本機 `skill_tree_dev`，並加入會員 API、交易內授予流程及 Dashboard 串接。D-05 相關驗證通過：API 會員隔離與技能完成授予整合案例 2 項、XP worker 授予／回滾整合案例 2 項、前端 achievement service 單元測試 7 項。完整 API runner 仍有 5 個既有獨立原因失敗（OpenAPI 舊斷言、忘記密碼契約、兩項 quiz-utils、Windows SIGTERM），與 D-05 無關。尚未做 production build 或瀏覽器驗收；需要 C 題庫的真實 quiz→XP→achievement 端到端驗收仍待後續整合。

本階段執行驗收與記錄，未修改功能程式碼、共用 API 契約或資料庫 Schema。所有 API／PostgreSQL 整合測試由 `backend/scripts/test-api.js` 執行；該 runner 強制要求 `TEST_DATABASE_URL`、資料庫名稱含 `test`、非 production 環境，並拒絕與 `DATABASE_URL` 指向同一資料庫。它對隔離測試資料庫重跑 migrations 後才執行測試。

## 1. 測試總覽

| 檢查 | 結果 | 備註 |
| --- | --- | --- |
| 前端 Node 單元測試 | 通過，27/27 | 技能樹、D-02 level service、D-04 progress service、D-05 achievement service |
| API／PostgreSQL 整合測試 | 部分通過，47/53 | 6 個失敗測試項目；其中一項是含另外兩項失敗的父測試彙總，實際有 5 個獨立原因 |
| D-01 XP worker 單元及 PostgreSQL 整合測試 | 通過，17 項 | 去重、交易回滾、lease fencing、重試、版本分類等；不代表 worker 已在正式啟動流程執行 |
| 前端 production build | 通過 | Vite build 成功 |
| 全專案 ESLint | 未通過，10 個錯誤 | 分布在 6 個既有檔案，見第 3 節 |
| `git diff --check` | 通過 | 有 LF/CRLF 轉換提示，沒有 whitespace error |

## 2. API／PostgreSQL 測試未通過項目與解法

### 2.1 OpenAPI 測試仍假設測驗建立路由不存在

**測試：**`health and CORS permit the implemented PUT route`
**實際結果：**測試期待 `spec.paths['/api/quizzes/attempts']` 為 `undefined`，但 OpenAPI 已列出 `POST /api/quizzes/attempts`（`createQuizAttempt`）。失敗內容是路由存在與測試舊斷言不符；測試名稱中的 PUT 也與目前 POST 方法不一致。

**解法：**由 C/E 確認目前建立測驗 POST 契約後，更新測試名稱與 assertion，檢查 POST 的安全性、Idempotency-Key、request/response schema；若決議不公開此路由，再同步移除 route/OpenAPI，而非只讓測試略過。

### 2.2 忘記密碼回應揭露信箱註冊狀態

**測試：**`forgot-password does not reveal whether an email exists`
**實際結果：**已註冊信箱回 `{ emailRegistered: true, codeSent: ... }`，未註冊信箱回 `{ emailRegistered: false, codeSent: false }`，兩者可被區分。API 測試因此失敗。這也與先前確認的「不揭露信箱是否註冊」方向不一致。

**解法：**由 A/E 確認並落實一致的回應契約：未知與已知信箱回相同 HTTP 狀態、相同 response shape 和相同通用訊息；移除 `emailRegistered`，也避免 `codeSent`、寄信錯誤或明顯的處理時間成為側信道。再更新 OpenAPI、前端提示及測試，確保兩種輸入的外部回應相同。

### 2.3 `Skill Tree API integration contract` 父測試彙總失敗

**測試：**`Skill Tree API integration contract`
**實際結果：**這是包含 2.1、2.2 兩個失敗子測試的父測試，因此 runner 另外列為一項失敗。它不是第三個獨立功能缺陷。

**解法：**修正 2.1、2.2 後重跑 API suite；確認父測試及兩個子測試都通過。

### 2.4 題目抽選測試無法穩定控制隨機結果

**測試：**`question selection returns a bounded, unique shuffled subset without mutating the source`
**實際結果：**測試傳入第三個 deterministic RNG 參數，但 `selectQuestions` 只接受兩個參數並直接呼叫 `Math.random()`，結果不是測試預期的固定子集合。

**解法：**由 C 決定測試策略：可為 `selectQuestions(questions, count, random = Math.random)` 加入可注入 RNG，並用符合演算法的確定輸入／預期值；或改測試只驗證長度、唯一性、來源陣列未變動等不依賴抽樣順序的性質。不要讓一般測試依賴真實隨機結果。

### 2.5 題目抽選未拒絕無效數量

**測試：**`question selection rejects invalid counts`
**實際結果：**`selectQuestions` 沒有檢查數量；請求數量大於來源長度、負數或小數時未拋出 `TypeError`。

**解法：**由 C 在抽選前驗證 `questions` 為陣列，`count` 為整數且介於 0 與可抽數量之間；明確決定 `count = 0` 是否允許，然後保留超量、負數、小數的拒絕測試。

### 2.6 Windows 環境下的 SIGTERM lifecycle 測試失敗

**測試：**`server starts, serves health, and closes cleanly on SIGTERM`
**實際結果：**server 已啟動且 health 回應成功，但測試呼叫子程序 `kill('SIGTERM')` 後得到 `code === null`，沒有觀察到預期的 graceful shutdown 訊息。這次執行環境是 Windows；Windows 子程序 signal 語意與 POSIX 不同，測試結果無法證明伺服器在 Linux 部署環境的 SIGTERM 行為。

**解法：**在 Linux CI 執行真正的 SIGTERM 整合測試；另將 shutdown 邏輯抽成可直接呼叫的 lifecycle helper，以一般 Node 測試驗證 `server.close()` 與 pool cleanup。Windows 上不要把 `child.kill('SIGTERM')` 的 exit code 當成 POSIX graceful shutdown 的唯一驗證方式。

## 3. ESLint 未通過項目與解法

原始驗收的全專案 ESLint 有 **10 個錯誤**，分布如下。本次 D-05 串接已移除 AchievementList 的未使用 imports/state；全專案 lint 尚未重跑，其餘列出的錯誤仍待各負責者處理。

| 檔案 | 錯誤 | 建議解法／負責範圍 |
| --- | --- | --- |
| `src/page/dashboard/components/AchievementList/AchievementList.jsx` | `NavArrowUp`、`NavArrowDown` 未使用；`setAchItemsShown` 未使用（3 項） | D：移除未使用 import/state，或完成原本預期的按鈕行為；同時應替換靜態成就假資料的後續整合工作 |
| `src/page/dashboard/components/XpOverview/XpOverview.jsx` | `refreshCount` 未使用 | D：接正式 XP 來源並使用資料更新狀態，或移除無效 state/listener |
| `src/page/dashboard/service/learningService.js` | `testEvent`、`testEvent3` 未使用（2 項） | D：此檔案使用的 mockdata 不供正式畫面使用，且目前搜尋不到正式畫面對此 service 的引用；依使用者指定保留 `learningService.js`，不刪除檔案。若修 ESLint，只移除未使用 imports，勿把該 mock service 接入正式畫面 |
| `src/page/shared-components/sidebar/Icon.jsx` | `React` import 未使用 | 共用前端負責者：移除自動 JSX runtime 不需要的 import |
| `src/page/skill-map/hooks/useProgress.js` | 兩個 effect 內同步呼叫 setState（2 項） | B：將可推導狀態改為 render-time derived state；儲存操作改成由使用者事件或適當副作用觸發，避免 effect 內同步修正 state |
| `src/services/progress.js` | `Object.entries` callback 的 `key` 未使用 | E／前端共用服務負責者：移除參數或改名 `_key` |

**驗證解法：**由各模組負責者修正後，再跑 `npm run lint`；不要為清除 lint 結果改變模組行為或忽略規則。

### `learningService.js` 與 mockdata 補充

`src/page/dashboard/service/learningService.js` 使用的 mockdata 不作為正式畫面資料來源。Repo 搜尋未找到正式畫面對 `learningService.js` 的 import／呼叫；正式 RecentActivity 使用正式學習紀錄 API。依使用者指定，`learningService.js` 先保留、不刪除。這項保留不表示該 mock service 已整合進正式畫面。
## 4. D-01～D-05 驗收判定

| 項目 | 判定 | 證據與限制 | 下一步解法 |
| --- | --- | --- | --- |
| D-01 XP 入帳 | 部分通過 | `xp-worker.js` 的單元與 PostgreSQL 整合測試 17 項通過，涵蓋 ledger 原子寫入、事件去重、lease fencing、失敗重試與終止狀態。但搜尋結果顯示 worker 只提供 service，沒有正式 worker process／排程啟動入口；API server 也沒有呼叫它。 | D/E：新增 server-only worker 入口或正式排程部署設定，定義輪詢、批次、優雅關閉、health/logging；再用 C 真實首次通過流程驗證「完成事件 → Outbox → worker → Ledger」端到端只入帳一次。 |
| D-02 等級 | 部分通過 | Level service 測試通過，但 `LevelOverview.jsx` 與 `XpOverview.jsx` 仍取 `mockUsers.Alice`，並有前端 `addXP` 測試按鈕；未用正式 ledger 餘額計算畫面等級。 | D/E：確認會員 XP 查詢契約或新增 session-scoped XP API；D 將 XP、等級元件改接正式資料並移除正式畫面中的 mock 發獎入口，再測試 loading/error/empty 和 XP 邊界。 |
| D-03 學習紀錄 | 通過（API／前端串接層級） | `GET /api/progress/history` 的 PostgreSQL API 測試通過，驗證會員隔離與排序；前端 RecentActivity 使用此服務，production build 成功。未執行瀏覽器登入後的手動端到端驗收。 | 若進部署驗收，於登入瀏覽器確認本人資料、空資料與錯誤畫面；維持 history 與 XP ledger 的資料來源區分。 |
| D-04 學習進度 | 部分通過 | 前端統計單元測試通過；API 整合測試中目錄版本、完成技能與 revision 測試通過。前端 `loadSkillProgress()` 組合兩個 endpoint，但沒有直接測它的版本不一致重試／登入瀏覽器畫面。 | D：為 `loadSkillProgress()` 加載入測試，涵蓋版本不一致重試成功／再次不符、API 失敗與 revision 原樣保留；再於登入瀏覽器驗證分類顯示。 |
| D-05 成就 | 部分通過 | D/E 已接受問卷選項。migration 016 已套用至本機 `skill_tree_dev`；程式新增版本化成就定義、複合主鍵取得紀錄、授予來源與 rule version、session-only achievements API、XP ledger／首次技能完成交易內授予及 Dashboard API UI。相關整合測試 4 項與前端單元測試 7 項通過；尚未做瀏覽器驗收。 | 真實 quiz→XP→achievement 端到端待 C 題庫整合；瀏覽器驗收可在 API 與題庫資料就緒後進行。 |

## 5. 跨模組依賴與風險

- **A（登入／session）：**會員 progress/history 使用 session 的 API 測試通過；forgot-password 回應仍洩漏信箱註冊狀態，應由 A/E 優先修正。
- **B（技能目錄／完成狀態）：**`GET /api/skills`、`GET /api/progress` 的目錄版本和完成資料整合測試通過；D-04 前端已依兩個 API 計算。
- **C（測驗／首次通過事件）：**completion／Outbox 相關 API 測試通過，但沒有正式執行中的 D worker，故真實 C→D XP 入帳仍未完成端到端驗收。
- **D（XP／等級／成就）：**worker 核心及純計算通過；XP/level UI 仍 mock；D-05 schema/API/授予流程/UI 已實作，尚待驗證。
- **E（資料庫／API）：**隔離測試資料庫 migrations 可重跑；forgot-password 契約與測試不一致。D/E 成就決議已確認，D-05 migration/API 已實作，尚待驗證。

## 6. 優先順序建議

1. **P1：**修正忘記密碼註冊狀態洩漏，讓已知與未知信箱外部回應一致。
2. **P1：**為 XP worker 建立正式執行入口並做 C→Outbox→Ledger 端到端驗收；否則 XP 可能只停留在待處理事件。
3. **P1：**將 XP／等級儀表板從固定 mock 會員改接正式會員資料，避免呈現錯誤帳戶數值。
4. **P2：**修正兩項 quiz-utils 測試／實作不一致，明確控制隨機源並驗證 count。
5. **P2：**調整 OpenAPI assertion 以符合目前已實作的 POST route；若契約不同，先由 C/E 定案再同步 route 與文件。
6. **P2：**在 Linux CI 驗證 SIGTERM graceful shutdown，並建立 Windows 可用的 shutdown helper 測試。
7. **P2：**由各負責模組處理第 3 節 10 個 ESLint 錯誤，再重跑全專案 lint。
8. **P2：**完成 D-05 Dashboard 瀏覽器驗收；補 D-04 API 載入版本競態測試及瀏覽器整合驗收。

## 7. Git 狀態

初次驗收時分支為 `feature/dashboard`，HEAD `e1add4d`。當時工作樹有未提交變更；下列檔案清單是初次驗收時的狀態。本次 D-05 更新未重新讀取 Git status，並新增下列程式與文件變更；原有工作未重置或覆蓋。

**本次 D-05 更新檔案：**

- `backend/migrations/016_d05_achievements.sql`
- `backend/src/services/achievement-service.js`
- `backend/src/services/progress-service.js`
- `backend/src/services/xp-worker.js`
- `backend/src/routes/progress.js`
- `backend/openapi.json`
- `src/page/dashboard/service/achievementService.js`
- `src/page/dashboard/components/AchievementList/AchievementList.jsx`
- `src/page/dashboard/components/AchievementList/AchievementList.css`
- `docs/api-contract.md`
- `docs/database-schema.md`
- `docs/integration-guides/d-achievements-design.md`
- `docs/integration-guides/d-e-achievements-review.md`
- `docs/integration-guides/d-phase6-acceptance-report.md`

**已修改檔案：**

- `backend/deploy/grant-runtime-role.sql`
- `backend/src/services/progress-service.js`
- `backend/test/api.integration.test.js`
- `backend/test/xp-worker.integration.test.js`
- `docs/api-contract.md`
- `docs/database-schema.md`
- `docs/integration-guides/b-skill-catalog-progress.md`
- `src/page/dashboard/components/LevelOverview/LevelOverview.jsx`
- `src/page/dashboard/components/RecentActivity/RecentActivity.css`
- `src/page/dashboard/components/RecentActivity/RecentActivity.jsx`
- `src/page/dashboard/components/SkillProgress/SkillProgress.css`
- `src/page/dashboard/components/SkillProgress/SkillProgress.jsx`
- `src/page/dashboard/service/levelService.js`

**未追蹤檔案：**

- `backend/migrations/014_skill_catalog_history.sql`
- `backend/migrations/015_xp_outbox_retry_terminal_state.sql`
- `backend/src/services/xp-worker.js`
- `backend/test/xp-worker.integration.test.js`
- `backend/test/xp-worker.test.js`
- `docs/integration-guides/d-achievements-design.md`
- `docs/integration-guides/d-e-achievements-review.md`
- `src/page/dashboard/service/achievementService.js`
- `src/page/dashboard/service/achievementService.test.js`
- `src/page/dashboard/service/levelService.test.js`
- `src/page/dashboard/service/skillProgress.js`
- `src/page/dashboard/service/skillProgress.test.js`
- `docs/integration-guides/d-phase6-acceptance-report.md`（本報告）

## 最終結論

D-01～D-05 **尚未全部達到正式跨模組完成**。D-03 在 API／前端串接層級通過；D-01、D-02、D-04、D-05 為部分通過。阻止整體通過的主要事項是：忘記密碼回應洩漏帳號狀態、XP worker 沒有正式執行入口、XP/等級畫面仍使用 mock、D-05 尚未完成瀏覽器驗收，以及 API suite 與 lint 尚有失敗。D-05 API、授予／回滾與前端計算測試已通過；真實 quiz→XP→achievement 端到端驗收仍需 C 題庫整合。

目前不建議宣稱 D 模組已完成跨模組整合或進入上線驗收。以上未通過項目已有逐項解法；修正後需重跑 API suite、D 模組測試、lint、build、`git diff --check`，並完成瀏覽器／跨模組端到端驗收。

## Stage 7 驗收附錄

本附錄保留上文的 Phase 6 歷史判定。Stage 7 前端證據與三筆修正 SHA 見 [D Dashboard 整合紀錄](../PR2-dashboard-integration.md#stage-7-驗收紀錄)。

| 任務 | 功能證據 | 維運或整合待驗 |
| --- | --- | --- |
| D-01 XP Worker | 隔離庫成功 claim 與入帳，Ledger 防重，精確退避及第五次終止 | CD-03 最低權限、正式常駐與目標平台生命週期 |
| D-02 XP 與等級 | 會員隔離、Ledger 加總、100 XP／Lv. 2 及空狀態與重試 | 正式部署串接 |
| D-03 學習紀錄 | 真實 API、完成時間排序、空狀態、錯誤與會員切換 | C 協作確認活動語意 |
| D-04 技能進度 | 目錄／進度版本一致，短暫錯配重試一次，持續錯配顯示錯誤 | B 正式目錄發布契約 |
| D-05 成就 | E01～E06、交易回滾、並行防漏發、技能型與 XP 型授予，以及標頭各狀態 | E 最低權限 |
| D-06 Dashboard | 五區畫面、Session、防延遲回應、BFCache、401 與八種 RWD | SESSION-01／02 跨模組驗收，CD-04 維持現行 |

Checkpoint G 的 H01 歷史 HTTP E2E 證明首次通過只完成一筆 Outbox 和一筆 100 XP Ledger，重考保存兩筆歷史且不重發。Stage 7 的隔離測試資料庫為 PostgreSQL 17 的 `skill_tree_d02_test_isolated`，清理後 fixture、Outbox、failpoint 和連線無殘留，Migration checksum 16/16 相符。此附錄未重新寫入測試庫。

G-1 的歷史完整後端回歸為 92 通過、6 個案例失敗及 1 個父測試失敗，REG-03 fixture 已修。OpenAPI、忘記密碼帳號存在性、REG-04 停權測試 fixture、INT-04、Windows SIGTERM 與全庫 ESLint 仍需處置。H02／CD-02 待 C 確認最新內容，CD-03 與正式部署待 E。D 模組功能 READY，候選回整及正式部署仍 BLOCKED。
