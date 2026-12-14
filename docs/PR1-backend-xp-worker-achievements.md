# PR1：D-01 Worker、XP API 與成就後端

## 修改的檔案

- `.gitattributes`
- `backend/migrations/014_skill_catalog_history.sql`
- `backend/migrations/015_xp_outbox_retry_terminal_state.sql`
- `backend/migrations/016_d05_achievements.sql`
- `backend/deploy/grant-runtime-role.sql`
- `backend/package.json`
- `backend/src/routes/auth.js`
- `backend/src/routes/progress.js`
- `backend/src/services/achievement-service.js`
- `backend/src/services/progress-service.js`
- `backend/src/services/xp-service.js`
- `backend/src/services/xp-worker.js`
- `backend/src/workers/xp-worker-process.js`
- `backend/test/api.integration.test.js`
- `backend/test/xp-service.test.js`
- `backend/test/xp-worker-process.test.js`
- `backend/test/xp-worker.integration.test.js`
- `backend/test/xp-worker.test.js`
- `backend/openapi.json`
- `docs/api-contract.md`
- `docs/database-schema.md`
- `docs/integration-guides/d-achievements-design.md`
- `docs/integration-guides/d-e-achievements-review.md`

## 修改的內容

- 新增 XP Outbox Worker Service：claim 事件、使用 Lease/token fencing 防止重複處理、依事件的 catalog version 計算 XP、交易內寫入 Ledger，並處理重試及終止狀態。
- 新增獨立 Worker Process 與 `npm run worker:xp` 啟動指令；Process 負責輪詢、避免批次重疊、記錄結果，以及等待執行中 batch 後關閉 Pool。
- 新增 Migration 014 技能分類版本快照、Migration 015 Outbox 失敗與終止狀態、Migration 016 成就定義及會員取得紀錄。
- 新增會員 XP 查詢和成就查詢 API；資料範圍由登入 Session 決定。
- XP 總額取自 `xp_ledger`，未處理 Outbox 不計入；成就由 XP 入帳或首次技能完成流程授予。
- 更新 runtime／Worker 權限、OpenAPI、API 契約和資料庫文件；`.gitattributes` 為 Migration 014～016 指定 LF 換行。
- `progress-service.js` 同時改動 D-04 catalog version 讀取及 D-05 成就授予，屬跨子模組變更。`api.integration.test.js` 也涵蓋 XP、成就與學習歷史案例。

## 驗收結果

以下為目前已知的既有驗收證據，並非本 PR 草稿建立時重新執行：

| 驗收項目 | 已知結果 |
| --- | --- |
| XP Worker Service 單元測試 | 9/9 通過 |
| Worker Process lifecycle 測試 | 9/9 通過 |
| D-01 PostgreSQL 整合測試 | 8/8 通過 |
| 隔離 Worker Process 驗收 | lesson 100、unit-challenge 150、final-challenge 200 XP；Ledger 合計 450，XP API 回傳 `"450"` |
| PostgreSQL Migration | PostgreSQL 17 隔離環境 Migration 001～016 初始化及 checksum 一致性曾確認通過 |

目前 `api.integration.test.js` 有未登入、會員隔離、偽造 `userId`、空 Ledger、Pending Outbox 排除及成就授予等案例；本次沒有重跑該 API suite，因此此處不宣稱這些案例在目前 HEAD 通過。

## 注意事項

- 合併前應以目前分支和隔離 PostgreSQL 17 測試資料庫重跑本 PR 涉及的 API、Worker 和 Migration 驗收。
- Migration 014 定義了 `publish_skill_catalog_version()`，但目前 Migration 001～016 未找到目錄發布呼叫點。請 B/E 確認正式發布流程會在更新目錄的同一交易呼叫它。
- Migration 015 會回填既有 Outbox 狀態；部署前由 E／資料庫負責人確認各目標環境舊資料的影響。
- Migration 014 無法還原未保存的舊分類快照；需確認待處理事件的 `catalogVersion` 均有對應 snapshot。
- 部署 SQL 建立專用 `skill_tree_xp_worker` role，而 Worker Process 讀取 `DATABASE_URL`。部署設定需確保 Worker 的連線使用專用角色，API 使用 runtime role。
- 真實 C 測驗至 Outbox、Worker、Ledger、成就的端到端，以及 Linux 部署環境的實際 graceful shutdown，仍需另行驗收。
- 跨模組 review：E 審 Migration／Schema／權限；B 審目錄版本發布；C 審 Outbox event contract；A 審 `auth.js` 會員 API。
- 過時的 `docs/integration-guides/d-phase6-acceptance-report.md` 不在本 PR 檔案內；該報告需更新到目前 HEAD 和最新測試結果後再提交。
