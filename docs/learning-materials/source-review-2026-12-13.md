# 五條主題路線教材來源覆核

覆核日期：2026-12-13
狀態：已建立五份繁體中文主教材初稿；來源逐單元掛接，仍待授課者／領域人員內容覆核。

## 編寫原則

- 以官方規格判定語言和平台行為，以官方或權威學習文件安排教學順序；不同類型的來源不互相取代。
- 本專題自行撰寫繁體中文解說、例子、練習和檢核，不把外部教材或證照考題整段搬入。
- 教材中的每個單元都能從介面「延伸查證」回到其來源；來源名稱標示繁體中文、英文或部分翻譯。
- 26 個單元和節點單元 ID 取自 `backend/migrations/013_skill_map_curriculum.sql`，前台按 API 的課程目錄組合節點，教材內容則依相同的類別與單元 ID 對應。

## 五份主教材與課程單元

| 路線 | 對應單元 | 主要依據 |
| --- | --- | --- |
| HTML | 01 認識 HTML；02 豐富網頁內容；03 網頁結構與語意；04 表單與綜合應用 | [MDN 繁體中文 HTML 課程](https://developer.mozilla.org/zh-TW/docs/Learn_web_development/Core/Structuring_content)、[WHATWG HTML Standard](https://html.spec.whatwg.org/multipage/)、W3C WAI 圖片替代文字、資料表格與表單標籤教學、MDN 音訊與影片無障礙教材 |
| CSS | 01 CSS 基礎語法；02 視覺樣式設計；03 盒模型與定位；04 Flexbox 排版；05 CSS Grid 排版；06 響應式與互動設計 | [MDN 繁體中文 CSS 入門](https://developer.mozilla.org/zh-TW/docs/Learn_web_development/Core/Styling_basics)、[MDN 繁體中文 CSS 排版](https://developer.mozilla.org/zh-TW/docs/Learn_web_development/Core/CSS_layout)、MDN 英文級聯、單位、Flexbox、Grid、media query、focus-visible 與 reduced-motion 單元，以及 [W3C WCAG 2.2 文字對比指引](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum) |
| JavaScript | 01 JavaScript 基礎語法；02 條件判斷與迴圈；03 函式與程式組織；04 陣列、物件與資料處理；05 DOM 與網頁互動；06 非同步與資料串接 | [MDN 繁體中文 JavaScript 指南](https://developer.mozilla.org/zh-TW/docs/Web/JavaScript/Guide)、[ECMAScript 規範](https://tc39.es/ecma262/)、MDN DOM、Fetch、模組、Web Storage 與 [Array.prototype.sort()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) 文件 |
| React | 01 React 與元件基礎；02 動態渲染與狀態；03 表單與元件資料管理；04 副作用與 API；05 頁面路由與共用狀態；06 React 專案整合 | [React 官方 Learn](https://react.dev/learn)、[React Router v7.18.6 Routing](https://reactrouter.com/7.18.6/start/declarative/routing)、[Vite 8 Guide](https://v8.vite.dev/guide/)、npm 官方文件 |
| Git | 01 版本控制基礎；02 版本管理與錯誤修正；03 分支管理與合併；04 GitHub 與團隊協作 | [Git 官方命令手冊](https://git-scm.com/docs)、[Pro Git 繁體中文部分翻譯](https://git-scm.com/book/zh-tw)、[GitHub Pull Request 文件](https://docs.github.com/en/pull-requests/get-started)、[GitHub Pages 發布文件](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) |

每個單元使用的精確來源 ID 與連結維護在 `src/page/learning-materials/materials.js` 的 `units.*.sources`；不在此複製第二份容易過期的逐單元清單。

## 語言、版本與證照範圍

- MDN 的 HTML、CSS 與 JavaScript 核心學習路徑有繁體中文內容；部分較細的 API、Flexbox、Grid 與 CSS 級聯頁面目前連至英文原文，畫面會標示語言。
- React 主教材引用的官方 Learn 與 API 文件以英文原文為主；繁中講解是本專題重新整理，不代表官方翻譯，也不宣稱 React 官方繁中內容完整。
- 本地 `package-lock.json` 鎖定版本為 React 19.3.1、React Router 7.18.6、Vite 8.3.8。工具操作細節需隨專案升版重看；React Router 文件固定連至 7.18.6，Vite 固定連至 v8 文件。
- Git 官方命令參考以英文提供；Pro Git 網站標示繁體中文為部分翻譯，故不能描述成全本繁中官方文件。教材命令語意以 Git 官方手冊核對。
- CSF [2024 年官方書目](https://www.tqc.org.tw/user/download/%E6%9B%B8%E5%96%AE1130906CSF.pdf)曾列出《TQC+ 網頁程式設計認證指南 HTML 5（第二版）》。該書目頁只能確認書名與發行資訊，不能證明目前考試範圍或涵蓋 React、現行 CSS、Git；本教材不宣稱為 TQC+ 應考教材。若未來要做證照對照，需先取用該證照最新官方科目範圍再比對。

## 需要留意的技術細節

- CSS 級聯不只看 specificity；教材也提醒來源、重要性、級聯層及順序的影響。
- `const` 限制綁定重新指派，不代表物件不可變；陣列 `sort()` 會原地排序，教材用淺層複製後再排序，並提醒巢狀物件仍可能共享參照。
- Fetch 遇到 HTTP 404 等狀態通常仍會回傳 `Response`，需檢查 `response.ok`；讀取 JSON 本身也可能失敗。
- React state 是渲染快照；Effect 只用於同步外部系統；Context 不取代一般 props；ref 更新不會觸發重新渲染。
- Git 的 `restore`、`reset`、`revert` 作用不同；教材提醒先看 `status` 和差異。Pull Request 與 GitHub Pages 是平台功能，須依 repository 權限和發布設定操作。

## 覆核邊界

本次已用官方文件核對教材中的重點定義、範例 API 和版本敏感項目，但這仍是團隊教材初稿，不等於第三方教學審查、認證機構背書或針對每位學生的教學成效驗收。前端建置與課堂實作尚未在本次來源覆核中執行；授課者可先按每單元的自我檢核和練習任務做人工試教，再提出修訂。
