# C｜測驗 API、冪等與永久通過橋接

C 負責測驗生命週期和判分；E 提供可共用的 Schema、身份 middleware、題庫來源、進度／XP service 與歷史投影。這份指南把已實作 routes 與 C 尚需完成的 routes 分開。

## 已接好的開始與讀題 API

1. 會員以 `POST /api/quizzes/attempts` body `{skillId}` 開始測驗，必須帶 `Idempotency-Key: <UUID>` header。
2. 伺服器驗會員 session、active skill、先修條件和正式題庫；C 首版只選已發布、啟用、未刪除、非 demo、完整解析、三選一單選且只有一個正解的題目。需要至少 5 道符合條件的題，建立時抽 5 道。
3. 建立同一 transaction 寫 `skill_title_snapshot`、題目與選項快照、key 和 fingerprint。只有測驗建立者可用 `GET /api/quizzes/attempts/:attemptId` 讀題；讀題不包含正解和解析。

**Idempotency-Key 白話說明：**它是「這次按下開始測驗」的請求編號。第一次回應若在網路中遺失，前端用同一編號和同一個 `skillId` 重送，後端會回原測驗、不重複建立。若要開始另一場，才產生新編號。它不是登入 token。完整情境和程式例子見[冪等鍵說明](../idempotency-key-guide.md)。

| 情境 | API 結果 |
| --- | --- |
| 首次成功 | `201` + attempt |
| 相同會員、相同 key、相同 body 重送 | `200` + 原 attempt |
| 相同 key 改了 skillId | `409 IDEMPOTENCY_KEY_REUSED` |
| 同 key 同 body 並行 | 只建立一筆；回應指向同 attempt |
| 新建同會員同技能測驗 | 舊 `in_progress` 保留並設 `cancelled`；舊 key 不重新啟用 |
| 舊 attempt 已取消 | `409 ATTEMPT_CANCELLED`；新操作使用新 key |

E 目前把「取消同會員同技能未完成測驗」作為候選範圍；這項取消範圍仍需 C review 確認。五個 MVP `skillId`、ready flag 和已通過技能是否可重考也仍需 owner 確認。

## C 要實作的作答與結算

共用 API 契約已有流程約束，但 route 還沒接上：

- `POST /api/quizzes/attempts/:attemptId/answers`，body `{ordinal,selectedChoices}`；C v1 僅收一個選項 index。已提交答案不可修改；回上一題只可檢視。
- 單題送出只回正確／錯誤，不回正解與解析；五題完成後由 result endpoint 統一回成績、通過狀態、正解和解析。
- Answer route 必須驗會員擁有 attempt、ordinal 在題目快照範圍、尚未作答，並從快照判分；不可信任瀏覽器提交的正確答案或 userId。
- 所有最後一題提交與結算需在一個 transaction 鎖定 attempt，確保一次完成；重送相同答案行為由 C 定義後補進 API contract，避免重複完成和 XP 事件。

答案 route 的完整 request/response 和錯誤碼應由 C 在實作前 review 後確認；目前不要把未實作 endpoint 當成可呼叫服務。

## 通過時如何呼叫 E 的 backend-only service

在 C 的 route transaction 中：先將 attempt 原子結算為 `completed` 並寫入結果；若首次通過，依序呼叫 `recordSkillCompletion(client,{userId,skillId,attemptId})`，再呼叫 `enqueueSkillFirstPassXpEvent(client,{userId,skillId,attemptId})`。兩個 service 使用同一個 Postgres client，所以作答結果、永久進度、revision 和 outbox event 可以一起 commit/rollback。

`userId` 從 `request.member.id` 取得。Completion service 檢查已完成且通過的 attempt；首次插入完成紀錄才增加 `revision`；重複呼叫不會重複完成。XP event 只會對第一次完成產生，金額留給 D 的規則決定。這些是 server-only functions，不是瀏覽器 API。

## 歷史查詢

C 的測驗歷史直接用 E 的 `GET /api/progress/history?skillId=<skillId>&limit=10`。游標必須沿用原 `skillId`；view 只投影完成測驗，不把 cancelled 或進行中 attempt 列出。不要另建重複 quiz history 表或 C 專屬歷史路由。

## C 需要協助確認／交付的項目

1. Review 開始／讀題 route 的 response、5 題 gate、舊 attempt cancel 範圍和 retired key retry 行為。
2. 明確正式五個 MVP skill IDs、教材 ready 訊號、已通過技能可否重考。
3. 提供 answer submit、result route 的 request/response/error code 契約，再實作 C-owned judge/settle flow。
4. 在同一 transaction 接入 E 的永久 completion 和 XP enqueue services；D 提供 worker 後再做 C-D 真實首通驗收。
5. 用獨立 PostgreSQL 測試庫驗證同 key race、不同會員隔離、答案不可修改、判分、重複結算不重複完成及 history 投影。
