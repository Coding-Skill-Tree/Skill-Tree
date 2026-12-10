# PR2：D Dashboard 正式資料串接

## 修改的檔案

- `src/page/dashboard/components/AchievementList/AchievementList.css`
- `src/page/dashboard/components/AchievementList/AchievementList.jsx`
- `src/page/dashboard/components/LevelOverview/LevelOverview.jsx`
- `src/page/dashboard/components/RecentActivity/RecentActivity.css`
- `src/page/dashboard/components/RecentActivity/RecentActivity.jsx`
- `src/page/dashboard/components/SkillProgress/SkillProgress.css`
- `src/page/dashboard/components/SkillProgress/SkillProgress.jsx`
- `src/page/dashboard/components/XpOverview/XpOverview.css`
- `src/page/dashboard/components/XpOverview/XpOverview.jsx`
- `src/page/dashboard/service/achievementService.js`
- `src/page/dashboard/service/achievementService.test.js`
- `src/page/dashboard/service/levelService.js`
- `src/page/dashboard/service/levelService.test.js`
- `src/page/dashboard/service/memberXpService.js`
- `src/page/dashboard/service/memberXpService.test.js`
- `src/page/dashboard/service/skillProgress.js`
- `src/page/dashboard/service/skillProgress.test.js`
- `docs/integration-guides/b-skill-catalog-progress.md`

## 修改的內容

- XP Overview 和 Level Overview 改讀登入會員的 XP API，依正式 XP 計算目前等級與等級進度，並呈現載入及錯誤狀態。
- Skill Progress 改讀技能目錄與會員進度 API，檢查兩者的 `catalogVersion`，依正式 `skillId` 彙總整體和分類完成數。
- Recent Activity 改正規化正式學習歷史 API 回應，不再從前端 XP 獎勵資料推算活動。
- Achievement List 改讀會員成就 API，依回傳狀態呈現成就及取得數量。
- 新增／更新 XP、等級、技能進度和成就 service 的單元測試；補充 B／D 技能目錄與進度整合指引。

## 驗收結果

本次建立文件時沒有執行測試或 Build，以下只記錄現有證據及其限制：

| 驗收項目 | 已知結果 |
| --- | --- |
| XP、等級、技能進度、成就前端 service 測試 | 專案中有對應測試檔；本次未執行，因此目前通過數未知 |
| 前端 production build | 舊版 Phase 6 報告記載曾通過；該報告快照不是目前 HEAD 的重新驗收 |
| Dashboard 瀏覽器驗收 | 未確認目前 HEAD 的登入畫面驗收結果 |
| D-04 版本競態 | 現有 `skillProgress.test.js` 包含版本不一致後重試成功、重試後仍不一致及 API 錯誤案例；本次未執行 |

合併前需在目前工作樹執行相關前端單元測試、ESLint 和 production build，並確認登入後的 Dashboard 顯示。不得以舊版 Phase 6 報告代替本次結果。

## 注意事項

- 本 PR 依賴 PR1 提供的會員 XP、進度／目錄、學習歷史及成就 API；API 路徑、欄位或 Session 行為若有調整，需同步更新前端 service 和測試。
- `skillProgress.js` 會同時請求 `/skills` 和 `/progress`，並在 catalog version 不一致時重試一次；需確認正式 B 目錄發布後 API 版本一致。
- `RecentActivity.jsx` 曾出現 Git 的 LF→CRLF 提示。提交前檢查其 diff，避免把非預期換行變更帶入 PR。
- `docs/integration-guides/d-phase6-acceptance-report.md` 記錄的 HEAD 與功能狀態已落後；更新前不要將舊測試結果描述為目前通過。
- 跨模組 review：B 審技能分類、技能 ID 與目錄版本；C 審學習活動呈現語意；E 審 API 欄位；D 審 XP／成就／進度 UI 狀態。
