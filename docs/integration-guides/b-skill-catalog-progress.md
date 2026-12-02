# B｜技能目錄、進度與學習地圖

E 提供技能目錄和會員進度的資料來源；B 負責節點呈現、解鎖規則和互動。前端只使用 API 回傳的 `skillId`，不要用 title 或節點陣列位置當識別碼。

## E 整合分支交付狀態

E 的整合候選分支已加入 catalog version 2。先套用 `013_skill_map_curriculum.sql`，再使用同一分支的 `/api/skills`；migration 會建立正式 5-track 課程並保留舊展示紀錄。這些本機變更尚未推送到共用遠端，正式串接前請先同步包含 migration 與 API contract 的 E 變更。

節點 ID 範圍：HTML `H01–H20`、CSS `C01–C28`、JavaScript `J01–J36`、React `R01–R28`、Git `G01–G20`。Unit ID 在每條路徑內排序，跨路徑會重複；以 `(track.id, unit.id)` 作為完整 unit key。

## 讀取資料

### 技能目錄

`GET /api/skills` 是公開唯讀 API，回傳 `{catalogVersion,categories,skills,tracks}`。B 地圖使用 `tracks`：5 條學習路徑，每條含路徑介紹和 `units`；每個 unit 含 `id`、`title`、`sortOrder`、`nodes`；每個 node 含 `id`、`title`、`type`、`topic`、`position`、`sortOrder`、`prerequisite`、`prerequisiteSkillIds`。`id` 與平面目錄中的 `skills[].skillId` 相同，C/D 繼續使用平面 `skills` 欄位。正式資料為 5 條路徑、26 個單元、132 個節點，版本 2。

### 會員進度

`GET /api/progress` 需會員 `sid`，回傳 `{catalogVersion,revision,completedSkillIds}`。`revision` 是字串，初始為 `"0"`；`completedSkillIds` 使用目錄相同的 `skillId`。E 不提供瀏覽器可任意寫完成狀態的 endpoint。

### 活動歷史

`GET /api/progress/history?skillId=H01&limit=10` 需會員 `sid`。目前只列完成測驗；回傳 `{items,nextCursor}`。載入更多時帶上相同篩選的 `skillId` 和回傳的 `nextCursor`：

```js
const first = await apiRequest("/progress/history?skillId=H01&limit=10");
if (first.nextCursor) {
  const next = await apiRequest(
    `/progress/history?skillId=H01&limit=10&cursor=${encodeURIComponent(first.nextCursor)}`
  );
}
```

游標綁定原始技能篩選；換 `skillId` 後必須重新從第一頁查詢。空歷史是 `items: []`，不代表 API 失敗。`catalogVersion` 不要拿來替換 `skillId`。

## 建議的前端資料流程

```mermaid
sequenceDiagram
  participant Map as 技能地圖
  participant API as 共用 API
  participant DB as PostgreSQL
  Map->>API: GET /api/skills
  API->>DB: 讀 active tracks / units / nodes / prerequisites
  DB-->>API: catalogVersion + nodes
  API-->>Map: skillId / position / prerequisites
  Map->>API: GET /api/progress（sid cookie）
  API->>DB: 依 session user 查完成摘要
  DB-->>API: revision + completedSkillIds
  API-->>Map: 會員可見的完成摘要
```

B 可以在前端依先修關係呈現 locked/current/completed，但完成資格的權威資料是 `completedSkillIds`。只有測驗真正通過後，由 C 的受信任 backend route 呼叫 E 的完成 service 更新進度；不要直接在瀏覽器 localStorage 或 API request 假造完成狀態。

## 資料庫與尚待提供內容

- `skill_categories`、`skills`、`skill_prerequisites` 為共享目錄資料。B 提供正式 `skillId`、分類、排序、位置、教材欄位和版本；E 維護 migration 與讀 API。
- C 的測驗建立會用 `skillId` 查 active 節點和先修資格；正式測驗還會檢查五題 C 相容題庫。題庫檢查不取代 B 的教材 readiness 決定。
- 現在 `GET /api/skills` 不回傳每技能測驗 ready 狀態；五個 MVP IDs 和 ready flag 尚待 B/C 對齊。不要在 client 自行推算 ready 後向使用者承諾測驗可開。
- B 的 PR #84 與 E worktree 曾修改同一個 demo map App；先對照最新 `main` 和 PR #84 變更，再整合唯讀 `/demo`，避免覆寫 B 的地圖互動。

## B 後續整合確認事項

1. 核對目錄版本 2 的正式 `skillId`、節點名稱和先修關係符合 Aiden 的 V2.1 計畫；未來資料異動需升版並保留歷史紀錄。
2. 確認 `position`、learningItems 和 prerequisite 欄位符合地圖畫面需求；若有差異，先對齊 API/schema contract。
3. 本候選分支的 map adapter 已接上 `/api/skills`；會員情境再接 `/api/progress` 和 `/api/progress/history`。完成紀錄由 C 的受信任測驗流程寫入，不由地圖前端自行寫入。
4. 以測試會員驗證完成節點顯示、先修鎖定、沒有歷史的空狀態和登出後 401 狀態。
