# C｜測驗、完成紀錄與 XP 整合

狀態更新：2026-12-12，依最新 upstream main e2bb5ae 整合。答案提交、結算和結果 API 已接上；V2.2 題庫 migration 017 覆蓋全部 132 個節點。獨立領域審題尚未記錄。

## 測驗題型與題庫

目前 quiz v1 支援單選題、固定三個選項、一個正解。題目必須是啟用、已發布、非 demo、未刪除資料；整題解析和每個選項的解析都必填。每個技能節點至少要有五題，建立測驗才會開放。

V2.2 題庫包含 681 題、132 個節點，每節點至少五題；正式題目由 backend/migrations/017_question_bank_v2_2.sql 匯入，完整內容與結構檢查見 [bank-v2.2.json](../question-bank/bank-v2.2.json)。題庫目前全部採三選一單選。V2.2 規格書為後段單元列有簡易實作方向與建議比例；現有測驗 API 和作答畫面只支援選擇題，因此本次依「僅整合既有 UI/API」範圍保留現行題型，後段實作題型尚未完成。

管理後台仍可將 2–10 個選項或多選題存成草稿。發布題目只接受三選一單選格式，並要求管理員選擇技能節點；前台以相同 skillId 查詢題目，只有該節點符合格式的正式題會進入抽題範圍。

## API 流程

| 順序 | Endpoint | 功能 |
| --- | --- | --- |
| 1 | GET /api/skills | 讀取節點目錄，包含 skillId、nodeType、學習項目和先修關係 |
| 2 | GET /api/skills/{skillId}/quiz-availability | 以登入會員身分檢查節點先修和可用題數；不回題目或正解 |
| 3 | POST /api/quizzes/attempts | 使用 Idempotency-Key 建立五題快照；建立時重新檢查題目與先修 |
| 4 | GET /api/quizzes/attempts/{attemptId} | 讀取本人快照；尚未作答時不洩漏正解，已答題只回傳使用者選擇，不回傳正誤 |
| 5 | POST /api/quizzes/attempts/{attemptId}/answers | 驗證 attempt owner、題號和單一選項；正式結算前可覆寫答案，不回傳正誤；結算後不可修改 |
| 6 | POST /api/quizzes/attempts/{attemptId}/complete | 重新計分；通過時在同一交易寫永久完成紀錄、revision 和首通 XP Outbox |
| 7 | GET /api/quizzes/attempts/{attemptId}/result | 僅供本人讀已完成測驗，回傳成績、正解、各選項解析和 XP 入帳狀態 |

attempt、題目和解析會複製到快照，後台日後編輯題目不會改變既有測驗結果。前台不能提供會員 ID、分數或正解來取代伺服器判斷。

## Progress 與 XP

第一次通過技能時，completion service 以會員和 skillId 唯一紀錄永久完成並增加 progress revision；只有新建立的 completion 才會新增 XP event。重考失敗不會取消已通過狀態，重複結算也不會再產生 XP event。

XP worker 依測驗建立時保存的 catalog version 和 nodeType 發放 XP，並在同一交易完成 ledger 與 Outbox。結果 API 回傳以下狀態：

| xpStatus | 意義 |
| --- | --- |
| not_earned | 本次未通過，xpAmount 為 0 |
| not_first_pass | 節點已由較早的測驗首次通過，本次不重複發獎 |
| pending / processing | 首通事件等待 worker 或正在處理，xpAmount 尚未入帳 |
| completed | ledger 已入帳，xpAmount 為實際點數 |
| failed | event 未能完成；需由營運檢查 worker 和 Outbox |

正式環境和本機開發都要另外維持一個 npm run worker:xp process；只啟動 API 不會消費 Outbox。前台結果頁會短暫查詢 pending/processing 狀態，完成入帳後顯示實際 XP。

## 驗證與維運

- 執行 npm run db:question-coverage，檢查每個 active node 的正式題數與 quiz v1 合格題數。
- 執行 npm run test:api 時設定獨立且名稱含 test 的 TEST_DATABASE_URL；測試包含 migration 重跑、會員作答結算、result XP 狀態和管理員發布題目。
- 前端測驗教學頁由技能目錄載入節點名稱和學習項目；會員先修狀態和可用題數透過 quiz-availability API 驗證。
- backend/openapi.json 描述技能 nodeType、題目 availability 和 quiz result response；API 文件不應暴露題庫管理正解給會員。

2026-12-12 本次隔離驗收：

- Migration 001–017 連續套用兩次成功；question coverage 顯示 132/132 個節點均達至少 5 題。
- 管理員新增 H01 題目後，會員測驗快照抽到該題；五題提交與結算成功；XP worker 依 H01 的 lesson nodeType 入帳 100 XP，結果 API 回傳 completed 和實際 XP。
- 前端 ESLint 通過，前端 44/44 個單元測試通過，正式 build 成功。
- npm run test:api 使用獨立測試資料庫通過 93/93；包含會員註冊與登入、技能目錄與進度版本、題目可用性、測驗作答與首通 XP、管理員題目流程、XP worker、migration 重跑與 forgot-password 不洩漏帳號資訊。
- V2.2 題庫檔含 681 題，覆蓋 132 個節點，每節點至少五題；題目結構檢查包含三選一答案、正解索引、完整選項解析和詳解。其中 56 題來自兩份 HTML 單元草稿，另 625 題由節點規則產生。獨立領域審題尚未記錄，規則產生題仍須內容審查，不能以自動結構檢查代替人工審題。
- 前台沿用既有地圖、儀表板和教學視窗版型；節點目錄、學習項目、解鎖條件、題庫可用數、XP、等級和完成進度由 API 提供。H01 會員測試完成 5/5 題後入帳 100 XP，並解鎖 H02。

## 作答草稿與正式提交

選取選項只顯示選取狀態，測驗期間不公布正誤。下一題／上一題會先保存尚未儲存的修改，保存失敗不切題；第五題的下一題按鈕改為提交測驗，確認全部最新答案已保存後才呼叫 complete。所有答案在 attempt completed 後才鎖定，正解及解析只透過結果 API 公布。

QuizPage 的 sessionStorage 只保存 attemptId 對應的未儲存答案、其伺服器基準選擇及目前題號。恢復時先驗證本人 attempt，再與伺服器答案比較；已同步或基準不符的草稿會被丟棄，避免覆蓋較新的已存答案。保存成功即移除對應草稿，正式完成後清除整份草稿。只支援同分頁重新整理恢復，不承諾多分頁修改衝突合併；伺服器交易依實際儲存順序處理。

API03 保留 POST 路徑與 request 欄位 ordinal、selectedChoices；answer response 僅包含 selectedChoices。API02 的 answer 同樣不含 isCorrect，answeredCount 表示已保存答案的題數而非連續鎖定進度。既有進行中 attempt 可繼續改答，已完成／取消的狀態限制不變。前後端須同步部署。

本次作答流程驗收（2026-12-20）：

- 前端 lint、build 通過；build 仍有既有的 bundle 大小提示。
- 本機專用 skill_tree_quiz_test_20261220 資料庫完成 API 測試 112/112，含覆寫、答案隔離、60/80 分門檻、完成鎖定，以及既有解鎖與 XP 整合測試。
- Playwright 使用 localhost:5174 前端、3001 API 與隔離測試會員，驗證前後切題、改答、未保存草稿重新整理恢復、過期草稿丟棄、保存成功清除草稿，以及中途／最後一題保存失敗均不結算。
- 正常流程 H01 改答後 5/5 通過，結果頁公布五題正解與解析；H02 解鎖，實際 XP worker 入帳 100 XP，側欄為 Lv.2；歷史新增一筆，已完成 attempt 重開導向結果頁。
