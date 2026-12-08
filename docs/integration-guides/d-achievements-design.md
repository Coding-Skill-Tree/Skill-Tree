# D-05 成就資料與整合決議

D/E 已接受問卷選項，依決議實作。問卷選項和最終選擇記錄於 [D/E 成就設計問卷](d-e-achievements-review.md)。

## 第一版成就規則

| ID | 名稱 | 條件 |
| --- | --- | --- |
| `first-steps` | 初次啟程 | 累積 XP 至少 100 |
| `learning-beginner` | 學習新手 | 完成技能數至少 1 |
| `steady-growth` | 穩定成長 | 完成技能數至少 5 |
| `keep-improving` | 持續精進 | 累積 XP 至少 500 |
| `skill-explorer` | 技能探索者 | 完成技能數至少 10 |

門檻使用「大於或等於」。完成技能數應由會員永久完成狀態去重計算；XP 應使用 `xp_ledger` 已入帳金額加總，不讀取 Outbox 的待處理金額或前端 mock。資格判定是純函式；它不表示成就已持久取得。

## 已確認資料模型

```sql
CREATE TABLE achievements (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  criterion_type TEXT NOT NULL CHECK (criterion_type IN ('total_xp', 'completed_skills')),
  threshold BIGINT NOT NULL CHECK (threshold > 0),
  display_order SMALLINT NOT NULL UNIQUE,
  rule_version INTEGER NOT NULL DEFAULT 1 CHECK (rule_version > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE member_achievements (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL REFERENCES achievements(id),
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  rule_version INTEGER NOT NULL CHECK (rule_version > 0),
  PRIMARY KEY (user_id, achievement_id)
);
```

複合主鍵確保同一會員同一成就只能取得一次。取得寫入使用 `INSERT ... ON CONFLICT (user_id, achievement_id) DO NOTHING`，並回傳首次新增的取得資料；`earned_at` 代表第一次取得時間，不因重送更新。定義資料應以 versioned seed／migration 管理，條件變更需明確決定是否影響既有取得紀錄。

## API 與整合依賴

會員端 `GET /api/progress/achievements` 只依 session 取得本人資料，回傳所有定義、`status`（`locked` 或 `earned`）及取得時間；未持久化取得資料不得標成 `earned`，也不公開 `eligible`。初版依定義順序回傳且不分頁；未取得者的 `earnedAt` 為 `null`。此 endpoint 已加入 Express 與 OpenAPI。

可信任後端由 `xp_ledger` 聚合 `SUM(amount)`，技能完成數由 `user_skill_completions` 取得。XP 入帳或首次技能完成時，在來源交易中評估並授予；複合唯一鍵確保重試不重複授予。D-05 migration、API、授予整合與 Dashboard 成就清單已實作；Phase 6 報告記錄尚待執行的驗證，以及需等待 C 題庫的真實端到端驗收。
