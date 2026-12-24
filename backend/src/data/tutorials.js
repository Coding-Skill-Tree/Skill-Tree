import { learningConcepts } from './learning-content.js';
import { nodeTeachingPitfalls } from './tutorial-node-pitfalls.js';

const categoryTerms = {
  H: { english: 'HTML (HyperText Markup Language)', chinese: '超文字標記語言' },
  C: { english: 'CSS (Cascading Style Sheets)', chinese: '階層式樣式表' },
  J: { english: 'JavaScript', chinese: 'JavaScript 程式語言' },
  R: { english: 'React', chinese: 'React 使用者介面程式庫' },
  G: { english: 'Git', chinese: '分散式版本控制系統' },
};

const nodeTerms = new Map(Object.entries({
  H01: ['web technologies', '網頁技術分工'], H02: ['HTML document structure', 'HTML 文件結構'],
  H03: ['HTML elements and attributes', 'HTML 元素與屬性'], H04: ['HTML headings and text semantics', 'HTML 標題與文字語意'],
  H05: ['HTML syntax and nesting', 'HTML 語法與巢狀結構'], H06: ['ordered and unordered lists', '有序與無序清單'],
  H07: ['hyperlinks and fragment identifiers', '超連結與片段識別碼'], H08: ['relative and root-relative URLs', '相對與根目錄相對網址'],
  H09: ['alternative text and media controls', '替代文字與媒體控制項'], H10: ['semantic article structure', '文章語意結構'],
  H11: ['generic container elements', '一般容器元素'], H12: ['HTML landmarks and sectioning elements', 'HTML 地標與區段元素'],
  H13: ['tabular data markup', '表格資料標記'], H14: ['web accessibility semantics', '網頁無障礙語意'],
  H15: ['semantic document structure', '語意化文件結構'], H16: ['HTML forms and submission', 'HTML 表單與提交'],
  H17: ['HTML input types', 'HTML 輸入欄位型別'], H18: ['form controls and labels', '表單控制項與標籤'],
  H19: ['constraint validation', '限制式驗證'], H20: ['accessible form design', '無障礙表單設計'],
  C01: ['CSS declarations and rulesets', 'CSS 宣告與規則集'], C02: ['CSS selectors', 'CSS 選擇器'],
  C03: ['CSS combinators and pseudo-classes', 'CSS 組合子與偽類'], C04: ['CSS cascade and specificity', 'CSS 層疊與特異性'],
  C05: ['cascade debugging', '層疊優先順序除錯'], C06: ['CSS color and opacity', 'CSS 色彩與不透明度'],
  C07: ['CSS typography', 'CSS 文字排印'], C08: ['CSS length units', 'CSS 長度單位'],
  C09: ['CSS borders and shadows', 'CSS 邊框與陰影'], C10: ['separation of content and presentation', '內容與呈現分離'],
  C11: ['CSS box model', 'CSS 盒模型'], C12: ['CSS display types', 'CSS 顯示類型'],
  C13: ['CSS sizing and overflow', 'CSS 尺寸與溢出'], C14: ['CSS positioning', 'CSS 定位'],
  C15: ['positioned layout', '定位版面配置'], C16: ['Flexbox axis model', 'Flexbox 主軸與交叉軸模型'],
  C17: ['Flexbox direction and wrapping', 'Flexbox 排列方向與換行'], C18: ['Flexbox alignment', 'Flexbox 對齊'],
  C19: ['Flex item sizing', 'Flex 項目尺寸計算'], C20: ['one-dimensional layout', '一維版面配置'],
  C21: ['CSS Grid tracks', 'CSS Grid 格線軌道'], C22: ['Grid line placement', 'Grid 格線定位'],
  C23: ['responsive grid tracks', '響應式格線軌道'], C24: ['two-dimensional dashboard layout', '儀表板二維版面配置'],
  C25: ['responsive media queries', '響應式媒體查詢'], C26: ['fluid sizing and object fitting', '流動尺寸與圖片適配'],
  C27: ['focus indication and reduced motion', '焦點提示與減少動態效果'], C28: ['responsive web design', '響應式網頁設計'],
  J01: ['JavaScript execution in browsers', '瀏覽器中的 JavaScript 執行'], J02: ['variable declarations and bindings', '變數宣告與綁定'],
  J03: ['JavaScript primitive types', 'JavaScript 基本型別'], J04: ['arithmetic and type conversion', '算術運算與型別轉換'],
  J05: ['template literals and string methods', '範本字面值與字串方法'], J06: ['program tracing', '程式執行追蹤'],
  J07: ['strict equality and logical operators', '嚴格相等與邏輯運算子'], J08: ['conditional statements', '條件陳述式'],
  J09: ['switch statements and conditional expressions', 'switch 陳述式與條件運算式'], J10: ['for loop', 'for 迴圈'],
  J11: ['while loop and loop control', 'while 迴圈與迴圈控制'], J12: ['accumulator pattern', '累加器模式'],
  J13: ['function declarations and calls', '函式宣告與呼叫'], J14: ['parameters, arguments, and return values', '參數、引數與回傳值'],
  J15: ['lexical scope', '詞法作用域'], J16: ['arrow functions', '箭頭函式'],
  J17: ['JavaScript exceptions', 'JavaScript 例外'], J18: ['function abstraction', '函式抽象化'],
  J19: ['array methods and mutation', '陣列方法與原地修改'], J20: ['iterables and array iteration', '可迭代物與陣列走訪'],
  J21: ['object property access', '物件屬性存取'], J22: ['array iteration methods', '陣列走訪方法'],
  J23: ['destructuring, spread, and rest', '解構、展開與其餘項目語法'], J24: ['array transformation and filtering', '陣列轉換與篩選'],
  J25: ['DOM querying', 'DOM 查詢'], J26: ['DOM text and class manipulation', 'DOM 文字與類別操作'],
  J27: ['DOM node creation', 'DOM 節點建立'], J28: ['DOM event handling', 'DOM 事件處理'],
  J29: ['form submission and default actions', '表單提交與預設行為'], J30: ['event-driven DOM updates', '事件驅動的 DOM 更新'],
  J31: ['ECMAScript modules', 'ECMAScript 模組'], J32: ['JSON serialization and Web Storage', 'JSON 序列化與網頁儲存空間'],
  J33: ['asynchronous programming and promises', '非同步程式設計與期約'], J34: ['Fetch API and HTTP responses', 'Fetch API 與 HTTP 回應'],
  J35: ['exception handling and interface states', '例外處理與介面狀態'], J36: ['asynchronous search application', '非同步搜尋應用程式'],
  R01: ['component-based user interfaces', '元件化使用者介面'], R02: ['JSX syntax', 'JSX 語法'],
  R03: ['function components', '函式元件'], R04: ['props and children', 'props 與巢狀內容'],
  R05: ['reusable component design', '可重用元件設計'], R06: ['conditional rendering', '條件式渲染'],
  R07: ['list rendering and keys', '列表渲染與識別鍵'], R08: ['React event handling', 'React 事件處理'],
  R09: ['state and rendering', '狀態與渲染'], R10: ['interactive state', '互動狀態'],
  R11: ['state updater functions', '狀態更新函式'], R12: ['immutable state updates', '不可變方式更新狀態'],
  R13: ['controlled form components', '受控表單元件'], R14: ['lifting state up', '向上提升狀態'],
  R15: ['derived interface state', '衍生介面狀態'], R16: ['effects and external systems', 'Effect 與外部系統同步'],
  R17: ['effect dependencies and cleanup', 'Effect 依賴與清理'], R18: ['API data fetching', 'API 資料取得'],
  R19: ['asynchronous request states', '非同步請求狀態'], R20: ['API search interface', 'API 搜尋介面'],
  R21: ['declarative routing', '宣告式路由'], R22: ['navigation and route parameters', '導覽與路由參數'],
  R23: ['React context API', 'React Context API'], R24: ['dynamic routes', '動態路由'],
  R25: ['React refs', 'React 參照（ref）'], R26: ['custom Hooks', '自訂 Hook'],
  R27: ['React debugging and production builds', 'React 除錯與正式建置'], R28: ['frontend application architecture', '前端應用程式架構'],
  G01: ['distributed version control', '分散式版本控制'], G02: ['repository initialization and configuration', '儲存庫初始化與設定'],
  G03: ['Git index and staging area', 'Git 索引與暫存區'], G04: ['commits and repository history', '提交與儲存庫歷史'],
  G05: ['first commit workflow', '首次提交流程'], G06: ['diff inspection', '差異檢視'],
  G07: ['restore and unstage operations', '還原與取消暫存操作'], G08: ['revert and reset', '反轉提交與重設參照'],
  G09: ['ignore rules', '忽略規則'], G10: ['safe history correction', '安全修正版本紀錄'],
  G11: ['branches and HEAD', '分支與 HEAD 參照'], G12: ['branch creation and switching', '分支建立與切換'],
  G13: ['merge and fast-forward', '合併與快轉'], G14: ['merge conflict resolution', '合併衝突解決'],
  G15: ['feature branch workflow', '功能分支工作流程'], G16: ['remote repositories and cloning', '遠端儲存庫與複製'],
  G17: ['pushing and upstream tracking', '推送與上游追蹤'], G18: ['fetching and pulling', '取得與整合遠端更新'],
  G19: ['pull requests and code review', '拉取請求與程式碼審查'], G20: ['GitHub Pages deployment', 'GitHub Pages 部署'],
}).map(([skillId, [english, chinese]]) => [skillId, { english, chinese }]));

const contextualTerms = {
  H02: { html: 'HTML 根元素', head: '文件中繼資料區', title: '文件標題' },
  G11: { head: '目前檢出的提交或分支參照' },
  J21: { key: '物件屬性名稱' },
  R07: { key: '同層列表項目的穩定識別鍵' },
  C08: { em: '字級相對長度單位' },
};

const glossary = new Map(Object.entries({
  'html': '超文字標記語言', 'css': '階層式樣式表', 'js': 'JavaScript 程式語言',
  'javascript': 'JavaScript 程式語言', 'browser': '瀏覽器', 'doctype': '文件類型宣告',
  'html element': 'HTML 根元素', 'head element': '文件中繼資料區', 'body': '文件主體',
  'title': '文件標題', 'tag': '標籤', 'element': '元素', 'attribute': '屬性',
  'nesting': '巢狀結構', 'comment': '註解', 'heading': '標題', 'paragraph': '段落',
  'line break': '換行', 'strong': '重要性標記', 'em': '語氣強調標記',
  'unordered list': '無序清單', 'ordered list': '有序清單', 'list item': '清單項目',
  'hyperlink': '超連結', 'href': '連結目的地屬性', 'target': '瀏覽環境目標',
  'url': '統一資源定位符', 'relative path': '相對路徑', 'absolute path': '絕對路徑',
  'image': '圖片', 'alt': '替代文字', 'accessibility': '無障礙', 'semantic markup': '語意標記',
  'form': '表單', 'action': '表單提交目的地', 'method': 'HTTP 方法', 'name': '表單欄位名稱',
  'input': '輸入欄位', 'label': '欄位標籤', 'radio': '單選按鈕', 'checkbox': '核取方塊',
  'select': '選擇欄位', 'textarea': '多行文字欄位', 'validation': '資料驗證',
  'property': '屬性', 'value': '值', 'declaration': '宣告', 'selector': '選擇器',
  'class': '類別選擇器', 'id': '識別碼選擇器', 'pseudo-class': '偽類', 'pseudo-element': '偽元素',
  'cascade': '層疊', 'specificity': '特異性', 'inheritance': '繼承', 'color': '文字色彩',
  'background': '背景', 'opacity': '不透明度', 'font-size': '字級', 'font-family': '字型',
  'font-weight': '字重', 'line-height': '行高', 'text-align': '文字對齊',
  'box model': '盒模型', 'content-box': '內容盒模型', 'border-box': '邊框盒模型',
  'display': '顯示方式', 'block': '區塊', 'inline': '行內', 'position': '定位方式',
  'flexbox': '彈性盒版面配置', 'grid': '格線版面配置', 'media query': '媒體查詢',
  'breakpoint': '斷點', 'mobile first': '行動優先設計', 'responsive web design': '響應式網頁設計',
  'transition': '轉場效果', 'focus-visible': '可見鍵盤焦點', 'reduced motion': '減少動態效果偏好',
  'primitive type': '基本型別', 'string': '字串', 'number': '數值', 'boolean': '布林值',
  'null': '刻意表示的空值', 'undefined': '尚未指定的值', 'operator': '運算子',
  'template literal': '範本字面值', 'strict equality': '嚴格相等', 'truthiness': '真值判定',
  'condition': '條件式', 'loop': '迴圈', 'function': '函式', 'parameter': '參數',
  'argument': '引數（呼叫時傳入的值）', 'return value': '回傳值', 'scope': '作用域',
  'arrow function': '箭頭函式', 'array': '陣列', 'index': '索引', 'callback function': '回呼函式',
  'object': '物件', 'object key': '物件屬性鍵', 'map': '映射／逐項轉換', 'filter': '篩選',
  'find': '尋找第一個符合項目', 'some': '是否存在符合項目', 'destructuring': '解構賦值',
  'spread': '展開語法', 'rest': '其餘參數／剩餘項目語法', 'dom': '文件物件模型',
  'document': '文件物件', 'event': '事件', 'event handler': '事件處理函式',
  'json': 'JavaScript 物件表示法', 'localstorage': '本機儲存空間', 'promise': '期約',
  'asynchronous': '非同步', 'api': '應用程式介面', 'http request': 'HTTP 請求',
  'response': '回應', 'error handling': '錯誤處理', 'module': '模組',
  'jsx': 'JavaScript XML 語法擴充', 'component': '元件', 'function component': '函式元件',
  'props': '元件屬性（父層傳入資料）', 'children': '元件巢狀內容',
  'conditional rendering': '條件式渲染', 'state': '狀態',
  'setter': '狀態更新函式', 're-render': '重新渲染', 'state snapshot': '狀態快照',
  'immutable update': '不可變方式更新', 'controlled component': '受控元件',
  'lifting state up': '向上提升狀態', 'effect': '副作用同步程序',
  'dependency array': '依賴陣列', 'cleanup': '清理函式', 'loading': '載入中狀態',
  'error': '錯誤狀態', 'empty state': '空資料狀態', 'router': '路由器',
  'context': '跨層資料脈絡', 'provider': '脈絡提供者', 'ref': '可變參照',
  'custom hook': '自訂 Hook', 'npm': 'JavaScript 套件管理工具', 'vite': '前端開發與建置工具',
  'repository': '版本儲存庫', 'git': '分散式版本控制系統', 'github': 'Git 儲存庫託管與協作平台',
  'staging area': '暫存區', 'commit': '提交（版本快照）', 'commit message': '提交訊息',
  'working tree': '工作目錄', 'branch': '分支', 'head': '目前檢出的提交或分支參照',
  'merge': '合併', 'fast-forward': '快轉合併', 'merge conflict': '合併衝突',
  'remote': '遠端儲存庫設定', 'origin': '常用預設遠端名稱', 'upstream': '上游追蹤分支',
  'pull request': '拉取請求（變更審查提案）', 'code review': '程式碼審查',
  'gitignore': 'Git 忽略規則檔', 'git fetch': '取得遠端參照與物件', 'git pull': '取得並整合遠端變更',
  'git push': '推送本機提交至遠端', 'git restore': '還原工作目錄或暫存區內容',
  'git revert': '以新提交反轉既有變更', 'git reset': '移動分支參照並依選項更新內容',
}));
export const tutorialNodeTerms = nodeTerms;

const examples = {
  H01: '<h1>學習筆記</h1>\n<p>HTML 組織內容，CSS 設定外觀，JavaScript 加入互動。</p>',
  H02: '<!doctype html>\n<html lang="zh-Hant">\n  <head><meta charset="utf-8"><title>首頁</title></head>\n  <body><h1>首頁</h1></body>\n</html>',
  H03: '<p class="intro">歡迎使用 <strong>Skill Tree</strong>。</p>\n<!-- 這是原始碼註解 -->',
  H04: '<h1>文章標題</h1>\n<h2>第一節</h2>\n<p>一段完整文字，<em>這個詞需要強調</em>。</p>',
  H05: '<main>\n  <h1>課程</h1>\n  <img src="tree.png" alt="樹狀學習地圖">\n</main>',
  H06: '<ol><li>先登入</li><li>再開啟設定</li></ol>\n<ul><li>鍵盤</li><li>滑鼠</li></ul>',
  H07: '<a href="/courses">課程</a>\n<a href="#faq">查看常見問題</a>\n<h2 id="faq">常見問題</h2>',
  H08: '<!-- /courses/html/index.html 指向 /courses/assets/map.svg -->\n<img src="../assets/map.svg" alt="課程地圖">',
  H09: '<img src="photo.jpg" alt="學員正在操作筆電">\n<video src="demo.mp4" controls></video>',
  H10: '<article><h1>文章</h1><p>引言與內文。</p><img src="diagram.svg" alt="流程圖"></article>',
  H11: '<div class="card">一般區塊 <span class="badge">新</span></div>',
  H12: '<header>網站名稱</header><nav>導覽</nav><main><article>文章</article></main><footer>頁尾</footer>',
  H13: '<table><caption>每週進度</caption><tr><th scope="col">週次</th><th scope="col">完成數</th></tr><tr><td>一</td><td>3</td></tr></table>',
  H14: '<h1>課程</h1><h2>單元一</h2><img src="chart.png" alt="本週完成三個節點">',
  H15: '<main><h1>課程</h1><section aria-labelledby="goal"><h2 id="goal">學習目標</h2><p>…</p></section></main>',
  H16: '<form action="/contact" method="post">\n  <label for="email">電子郵件</label>\n  <input id="email" name="email" type="email" autocomplete="email" required>\n  <button type="submit">送出</button>\n</form>',
  H17: '<label for="age">年齡</label>\n<input id="age" name="age" type="number" min="0" step="1">\n<label for="email">電子郵件</label>\n<input id="email" name="email" type="email">',
  H18: '<fieldset>\n  <legend>選擇方案</legend>\n  <label><input type="radio" name="plan" value="basic"> 基礎</label>\n  <label><input type="radio" name="plan" value="pro"> 進階</label>\n</fieldset>\n<label><input type="checkbox" name="topics" value="html"> HTML</label>',
  H19: '<form>\n  <label for="name">姓名</label>\n  <input id="name" name="name" required minlength="2">\n  <button type="submit">儲存</button>\n</form>',
  H20: '<main>\n  <h1>關於我</h1>\n  <form action="/contact" method="post">\n    <label for="email">電子郵件</label>\n    <input id="email" name="email" type="email" autocomplete="email" required>\n    <button type="submit">送出</button>\n  </form>\n</main>',
  C01: '/* site.css */\n.card { color: #223; padding: 1rem; }\n/* HTML: <link rel="stylesheet" href="site.css"> */',
  C02: 'p { color: #333; }\n.notice { font-weight: 700; }\n#main-title { color: navy; }',
  C03: '.menu a { color: navy; }\n.menu > a { font-weight: 700; }\nbutton:hover { opacity: .8; }',
  C04: '.card { color: #333; }\n.card.notice { color: navy; }',
  C05: '/* 先確認選擇器有匹配，再檢查來源、cascade layer、specificity 和順序 */\n.card.notice { color: navy; }',
  C06: '.alert { color: #7a1f1f; background-color: #fff2f2; }',
  C07: 'p { font-family: sans-serif; font-size: 1rem; line-height: 1.6; text-align: start; }',
  C08: ':root { font-size: 16px; }\n.card { padding: 1rem; width: 80vw; }',
  C09: '.card { border: 1px solid #ccd; border-radius: .5rem; box-shadow: 0 2px 8px #0002; }',
  C10: '<!-- index.html -->\n<article class="card"><h2>課程</h2><p>說明</p></article>\n\n/* styles.css */\n.card { border: 1px solid #ccd; padding: 1rem; }',
  C11: '* { box-sizing: border-box; }\n.card { width: 20rem; padding: 1rem; border: 1px solid; }',
  C12: '.item { display: inline-block; width: 8rem; }\n.hidden { display: none; }',
  C13: '.content { width: 100%; max-width: 60rem; overflow-wrap: anywhere; }',
  C14: '.card { position: relative; }\n.badge { position: absolute; inset-block-start: 0; inset-inline-end: 0; }',
  C15: '.card { position: relative; }\n.badge { position: absolute; inset: .5rem .5rem auto auto; }\nnav { position: sticky; top: 0; }',
  C16: '.row { display: flex; flex-direction: row; }',
  C17: '.cards { display: flex; flex-direction: row; flex-wrap: wrap; }',
  C18: '.toolbar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }',
  C19: '.item { flex: 1 1 14rem; }',
  C20: '.cards { display: flex; flex-wrap: wrap; gap: 1rem; }\n.card { flex: 1 1 14rem; }',
  C21: '.layout { display: grid; grid-template-columns: 1fr 2fr; gap: 1rem; }',
  C22: '.layout { display: grid; grid-template-areas: "nav main"; }\nnav { grid-area: nav; } main { grid-area: main; }',
  C23: '.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem; }',
  C24: '.dashboard { display: grid; grid-template-columns: 16rem 1fr; grid-template-areas: "nav main"; }',
  C25: '.cards { display: grid; grid-template-columns: 1fr; }\n@media (min-width: 48rem) { .cards { grid-template-columns: repeat(3, 1fr); } }',
  C26: '.title { font-size: clamp(1.5rem, 4vw, 3rem); }\n.hero-image {\n  display: block;\n  width: 100%;\n  aspect-ratio: 16 / 9;\n  object-fit: cover; /* 保持圖片比例並裁切超出容器的部分 */\n}',
  C27: '.animated { transition: transform 300ms ease; }\n.animated:hover,\n.animated:focus-visible { transform: translateY(-2px); }\n.animated:focus-visible { outline: 3px solid royalblue; outline-offset: 3px; }\n@media (prefers-reduced-motion: reduce) {\n  .animated { transition: none; transform: none; }\n}',
  C28: '.page { display: grid; grid-template-columns: 1fr; }\n@media (min-width: 48rem) { .page { grid-template-columns: 16rem 1fr; } }',
  J01: '<script src="app.js" defer></script>\n// app.js\nconsole.log("頁面已載入");',
  J02: 'let score = 0;\nconst learner = { name: "小安" };\nscore += 1;\nlearner.name = "小美"; // const 不能重綁 learner，但物件內容仍可變\nconsole.log(score, learner.name); // 1 小美',
  J03: 'typeof "HTML"; // "string"\ntypeof 3; // "number"\ntypeof null; // "object"（歷史相容結果）',
  J04: 'const quantity = Number("3");\nconst total = quantity * 2; // 6',
  J05: 'const name = "小安";\nconst message = `你好，${name}`;\nmessage.includes("小安"); // true',
  J06: 'let total = 2;\ntotal = total + 3;\nconsole.log(total); // 5',
  J07: '0 || 5;     // 5\n0 && 5;     // 0\n0 === false; // false',
  J08: 'const score = 82;\nif (score >= 80) console.log("通過");\nelse console.log("再練習");',
  J09: 'const day = "Mon";\nconst label = day === "Mon" ? "週一" : "其他日期";',
  J10: 'for (let i = 0; i < 3; i += 1) {\n  console.log(i);\n}',
  J11: 'let i = 0;\nwhile (i < 3) { i += 1; if (i === 2) continue; console.log(i); }',
  J12: 'const scores = [70, 90];\nlet total = 0;\nfor (const score of scores) total += score;',
  J13: 'function greet(name) { return `你好，${name}`; }\ngreet("小安");',
  J14: 'function add(left, right) { return left + right; }\nadd(2, 3); // left/right 是 parameters，2/3 是 arguments',
  J15: 'function show() {\n  const message = "函式作用域";\n  return message;\n}\n\nconsole.log(show()); // 函式作用域\n// message 只能在 show 函式內直接存取',
  J16: 'const double = (number) => number * 2;\nconst label = (value) => { return String(value); };',
  J17: 'try {\n  console.log(accountId); // 綁定已建立，但尚未初始化\n  let accountId = "ST-204";\n} catch (error) {\n  console.error(error.name); // ReferenceError：處於暫時性死區\n}\n\ntry {\n  console.log(missingAccountId); // 沒有宣告此名稱\n} catch (error) {\n  console.error(error.name); // ReferenceError：找不到綁定\n}',
  J18: 'function formatPrice(amount) { return `$${amount.toFixed(2)}`; }\nformatPrice(12);',
  J19: 'const values = [1, 2];\nvalues.push(3); // push 會修改原陣列\nconst copy = values.slice(0, 2); // slice 建立新陣列\nconsole.log(values); // [1, 2, 3]\nconsole.log(copy);   // [1, 2]',
  J20: 'for (const learner of ["小安", "小美"]) console.log(learner);',
  J21: 'const learner = { name: "小安", score: 90 };\nconst name = learner.name;\nconst score = learner["score"];\nconsole.log(name, score); // 小安 90',
  J22: 'const scores = [55, 80, 95];\nconst passing = scores\n  .filter((score) => score >= 60)\n  .map((score) => score + 5);\nconsole.log(passing); // [85, 100]',
  J23: 'const [first, ...others] = [1, 2, 3];\nconst profile = { name: "小美", level: 2 };\nconst updated = { ...profile, name: "小安" };\nconsole.log(first, others); // 1 [2, 3]\nconsole.log(profile.name, updated.name); // 小美 小安',
  J24: 'const products = [\n  { name: "筆記本", price: 5 },\n  { name: "鍵盤", price: 12 },\n];\nconst affordable = products.filter((item) => item.price < 10);\nconsole.log(affordable.map((item) => item.name)); // ["筆記本"]',
  J25: '<h1 id="page-title">課程</h1>\n<button type="button">開始</button>\n\nconst heading = document.querySelector("#page-title");\nconst buttons = document.querySelectorAll("button");\nconsole.log(heading.textContent, buttons.length); // 課程 1',
  J26: '<p id="output">尚未完成</p>\n\nconst output = document.querySelector("#output");\noutput.textContent = "已完成";\noutput.classList.add("success");\nconsole.log(output.textContent); // 已完成',
  J27: '<ul id="topics"><li>HTML</li></ul>\n\nconst item = document.createElement("li");\nitem.textContent = "CSS";\ndocument.querySelector("#topics").append(item);\n// 清單現在包含 HTML 和 CSS',
  J28: '<button id="save" type="button">儲存</button>\n\nconst button = document.querySelector("#save");\nbutton.addEventListener("click", (event) => {\n  event.currentTarget.textContent = "已儲存";\n});\n// 點擊後按鈕文字會改變',
  J29: '<form id="profile-form">\n  <label for="name">姓名</label>\n  <input id="name" name="name" value="小安">\n  <button type="submit">送出</button>\n</form>\n\nconst form = document.querySelector("#profile-form");\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n  const data = new FormData(event.currentTarget);\n  console.log(data.get("name")); // 小安\n});',
  J30: '<button id="add" type="button">增加</button>\n<output id="count">0</output>\n\nlet count = 0;\nconst button = document.querySelector("#add");\nconst output = document.querySelector("#count");\nbutton.addEventListener("click", () => {\n  count += 1;\n  output.textContent = String(count);\n});\n// 每次點擊都會更新畫面上的數字',
  J31: 'export function add(a, b) { return a + b; }\n// 另一個檔案：import { add } from "./math.js";',
  J32: 'localStorage.setItem("progress", JSON.stringify({ count: 3 }));\nconst data = JSON.parse(localStorage.getItem("progress"));',
  J33: 'function waitForMessage() {\n  return Promise.resolve("資料已準備好");\n}\n\nasync function load() {\n  const message = await waitForMessage();\n  return `${message}，可以顯示畫面`;\n}\n\nload().then(console.log); // 資料已準備好，可以顯示畫面',
  J34: 'async function loadItems() {\n  const response = await fetch("/api/items");\n  if (!response.ok) {\n    throw new Error(`HTTP ${response.status}`);\n  }\n  const items = await response.json();\n  return items;\n}\n\nloadItems().then(console.log).catch(console.error);\n// fetch 需在瀏覽器或支援 fetch 的執行環境呼叫',
  J35: 'async function save() {\n  return Promise.reject(new Error("網路連線失敗"));\n}\n\nasync function submitForm() {\n  console.log("載入中");\n  try {\n    await save();\n    console.log("已儲存");\n  } catch (error) {\n    console.log(`儲存失敗：${error.message}`);\n  } finally {\n    console.log("關閉載入狀態");\n  }\n}\n\nsubmitForm();\n// await 讓 rejected Promise 進入這個 catch',
  J36: 'const status = document.querySelector("#status");\nconst resultList = document.querySelector("#results");\nconst savedList = document.querySelector("#saved");\nconst savedProducts = JSON.parse(localStorage.getItem("savedProducts") || "[]");\n\nfunction renderSavedProducts() {\n  savedList.textContent = savedProducts.map((product) => product.name).join("、") || "尚未收藏";\n}\n\nfunction saveProduct(product) {\n  if (savedProducts.some((saved) => saved.id === product.id)) return;\n  savedProducts.push(product);\n  localStorage.setItem("savedProducts", JSON.stringify(savedProducts));\n  renderSavedProducts();\n}\n\nfunction renderResults(products) {\n  resultList.replaceChildren();\n  for (const product of products) {\n    const item = document.createElement("li");\n    item.textContent = `${product.name}：$${product.price} `;\n    const button = document.createElement("button");\n    button.type = "button";\n    button.textContent = "收藏";\n    button.addEventListener("click", () => saveProduct(product));\n    item.append(button);\n    resultList.append(item);\n  }\n}\n\nasync function searchProducts(query) {\n  status.textContent = "搜尋中";\n  try {\n    const response = await fetch(`/api/products?q=${encodeURIComponent(query)}`);\n    if (!response.ok) throw new Error(`HTTP ${response.status}`);\n    const products = await response.json();\n    const affordable = products.filter((product) => product.price <= 100);\n    renderResults(affordable);\n    status.textContent = `找到 ${affordable.length} 件百元內商品` ;\n  } catch (error) {\n    resultList.replaceChildren();\n    status.textContent = `搜尋失敗：${error.message}`;\n  }\n}\n\nrenderSavedProducts();\nsearchProducts("鍵盤");',
  R01: 'function App() { return <h1>課程首頁</h1>; }\nexport default App;',
  R02: 'function Title({ name }) {\n  return <><h1 className="title">{name}</h1><p>歡迎</p></>;\n}',
  R03: 'function CourseCard() {\n  return <article><h2>HTML 入門</h2></article>;\n}',
  R04: 'function Greeting({ name, children }) {\n  return <section><h2>{name}</h2>{children}</section>;\n}',
  R05: 'function ProductCard({ product }) {\n  return <article><h2>{product.name}</h2><p>{product.price}</p></article>;\n}',
  R06: 'function Quiz() {\n  return <section>測驗已開放</section>;\n}\n\nfunction QuizEntry({ isReady }) {\n  if (isReady) return <Quiz />;\n  return <p>尚未開放</p>;\n}\n\n// true 顯示測驗內容，false 顯示提示文字',
  R07: 'const items = [\n  { id: "h01", name: "HTML" },\n  { id: "c01", name: "CSS" },\n];\n\nfunction SkillList() {\n  return <ul>{items.map((item) => (\n    <li key={item.id}>{item.name}</li>\n  ))}</ul>;\n}',
  R08: 'function SaveButton() {\n  function handleClick() { console.log("已儲存"); }\n  return <button onClick={handleClick}>儲存</button>;\n}',
  R09: 'import { useState } from "react";\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(count + 1)}>已點擊 {count} 次</button>;\n}',
  R10: 'import { useState } from "react";\n\nfunction FavoriteButton() {\n  const [saved, setSaved] = useState(false);\n  return (\n    <button onClick={() => setSaved((current) => !current)}>\n      {saved ? "已收藏" : "收藏"}\n    </button>\n  );\n}',
  R11: 'import { useState } from "react";\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  function addTwo() {\n    setCount((previousCount) => previousCount + 1);\n    setCount((previousCount) => previousCount + 1);\n  }\n  return <button onClick={addTwo}>目前 {count}</button>;\n}\n// 函式更新會依序使用前一次排程後的值',
  R12: 'import { useState } from "react";\n\nfunction TaskList() {\n  const [items, setItems] = useState([{ id: "a", done: false }]);\n  function completeTask(id) {\n    setItems((currentItems) => currentItems.map((item) => item.id === id ? { ...item, done: true } : item));\n  }\n  return <button onClick={() => completeTask("a")}>標記完成</button>;\n}',
  R13: 'import { useState } from "react";\n\nfunction EmailField() {\n  const [email, setEmail] = useState("");\n  return (\n    <label>電子郵件\n      <input value={email} onChange={(event) => setEmail(event.target.value)} />\n    </label>\n  );\n}',
  R14: 'import { useState } from "react";\n\nfunction SearchBox({ value, onChange }) {\n  return <input value={value} onChange={(event) => onChange(event.target.value)} />;\n}\n\nfunction CourseSearch() {\n  const [query, setQuery] = useState("");\n  return <SearchBox value={query} onChange={setQuery} />;\n}',
  R15: 'import { useState } from "react";\n\nconst tasks = [\n  { id: "html", title: "HTML 文件結構" },\n  { id: "css", title: "CSS 選擇器" },\n];\n\nfunction TaskSearch() {\n  const [query, setQuery] = useState("");\n  const normalizedQuery = query.trim().toLocaleLowerCase();\n  const visibleTasks = tasks.filter((task) => task.title.toLocaleLowerCase().includes(normalizedQuery));\n\n  return (\n    <>\n      <label>搜尋課程 <input value={query} onChange={(event) => setQuery(event.target.value)} /></label>\n      <ul>{visibleTasks.map((task) => <li key={task.id}>{task.title}</li>)}</ul>\n      {visibleTasks.length === 0 && <p>找不到符合的課程</p>}\n    </>\n  );\n}',
  R16: 'import { useEffect, useState } from "react";\n\nfunction ConnectionStatus({ serverUrl }) {\n  const [connected, setConnected] = useState(false);\n  useEffect(() => {\n    const socket = new WebSocket(serverUrl);\n    socket.addEventListener("open", () => setConnected(true));\n    socket.addEventListener("close", () => setConnected(false));\n    return () => socket.close();\n  }, [serverUrl]);\n  return <p>{connected ? "已連線" : "連線中或已中斷"}</p>;\n}',
  R17: 'import { useEffect, useState } from "react";\n\nfunction SearchBox({ query }) {\n  const [readyQuery, setReadyQuery] = useState(query);\n  useEffect(() => {\n    const timerId = setTimeout(() => setReadyQuery(query), 300);\n    return () => clearTimeout(timerId);\n  }, [query]);\n  return <p>準備搜尋：{readyQuery}</p>;\n}',
  R18: 'import { useEffect, useState } from "react";\n\nfunction CourseList() {\n  const [courses, setCourses] = useState([]);\n  const [loading, setLoading] = useState(true);\n  const [error, setError] = useState("");\n\n  useEffect(() => {\n    const controller = new AbortController();\n    async function loadCourses() {\n      try {\n        const response = await fetch("/api/courses", { signal: controller.signal });\n        if (!response.ok) throw new Error(`HTTP ${response.status}`);\n        setCourses(await response.json());\n      } catch (requestError) {\n        if (requestError.name !== "AbortError") setError(requestError.message);\n      } finally {\n        if (!controller.signal.aborted) setLoading(false);\n      }\n    }\n    loadCourses();\n    return () => controller.abort();\n  }, []);\n\n  if (loading) return <p>載入中…</p>;\n  if (error) return <p role="alert">{error}</p>;\n  return <ul>{courses.map((course) => <li key={course.id}>{course.title}</li>)}</ul>;\n}',
  R19: 'function ResultPanel({ loading, error, items }) {\n  if (loading) return <p>載入中…</p>;\n  if (error) return <p role="alert">{error}</p>;\n  if (!items.length) return <p>目前沒有資料</p>;\n  return <ul>{items.map((item) => <li key={item.id}>{item.title}</li>)}</ul>;\n}',
  R20: 'import { useEffect, useState } from "react";\n\nfunction CourseSearch() {\n  const [query, setQuery] = useState("");\n  const [courses, setCourses] = useState([]);\n  const [status, setStatus] = useState("idle");\n\n  useEffect(() => {\n    const term = query.trim();\n    if (!term) {\n      setCourses([]);\n      setStatus("idle");\n      return;\n    }\n\n    const controller = new AbortController();\n    setStatus("loading");\n    async function search() {\n      try {\n        const response = await fetch(`/api/courses?q=${encodeURIComponent(term)}`, { signal: controller.signal });\n        if (!response.ok) throw new Error(`HTTP ${response.status}`);\n        const results = await response.json();\n        setCourses(results);\n        setStatus(results.length ? "success" : "empty");\n      } catch (error) {\n        if (error.name !== "AbortError") setStatus("error");\n      }\n    }\n    search();\n    return () => controller.abort();\n  }, [query]);\n\n  return (\n    <section>\n      <label>搜尋課程 <input value={query} onChange={(event) => setQuery(event.target.value)} /></label>\n      {status === "loading" && <p>搜尋中…</p>}\n      {status === "error" && <p role="alert">搜尋失敗，請稍後再試。</p>}\n      {status === "empty" && <p>找不到符合的課程。</p>}\n      <ul>{courses.map((course) => <li key={course.id}>{course.title}</li>)}</ul>\n    </section>\n  );\n}',
  R21: 'import { BrowserRouter, Route, Routes } from "react-router-dom";\nimport Home from "./pages/Home.jsx";\nimport CourseList from "./pages/CourseList.jsx";\n\nfunction App() {\n  return (\n    <BrowserRouter>\n      <Routes>\n        <Route path="/" element={<Home />} />\n        <Route path="/courses" element={<CourseList />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}',
  R22: 'import { Link, useNavigate, useParams } from "react-router-dom";\n\nfunction CourseActions() {\n  const { courseId } = useParams();\n  const navigate = useNavigate();\n  return (\n    <p>\n      <Link to={`/courses/${courseId}`}>查看課程</Link>{" "}\n      <button onClick={() => navigate("/courses")}>回課程列表</button>\n    </p>\n  );\n}',
  R23: 'import { createContext, useContext } from "react";\n\nconst ThemeContext = createContext("light");\nfunction Page() {\n  const theme = useContext(ThemeContext);\n  return <main data-theme={theme}>目前佈景：{theme}</main>;\n}\nfunction App() {\n  return <ThemeContext.Provider value="dark"><Page /></ThemeContext.Provider>;\n}',
  R24: 'import { Route, Routes } from "react-router-dom";\nimport ProductList from "./ProductList.jsx";\nimport ProductDetail from "./ProductDetail.jsx";\n\nfunction ProductRoutes() {\n  return (\n    <Routes>\n      <Route path="/products" element={<ProductList />} />\n      <Route path="/products/:id" element={<ProductDetail />} />\n    </Routes>\n  );\n}\n// 這個 Routes 要放在已設定的 BrowserRouter 內',
  R25: 'import { useRef } from "react";\n\nfunction SearchForm() {\n  const inputRef = useRef(null);\n  return (\n    <>\n      <input ref={inputRef} aria-label="搜尋課程" />\n      <button onClick={() => inputRef.current?.focus()}>聚焦搜尋欄</button>\n    </>\n  );\n}',
  R26: 'import { useState } from "react";\n\nfunction useToggle(initialValue = false) {\n  const [value, setValue] = useState(initialValue);\n  const toggle = () => setValue((current) => !current);\n  return [value, toggle];\n}\n\nfunction FavoriteButton() {\n  const [saved, toggleSaved] = useToggle();\n  return <button onClick={toggleSaved}>{saved ? "已收藏" : "收藏"}</button>;\n}',
  R27: 'import Layout from "./components/Layout.jsx";\nimport SearchForm from "./components/SearchForm.jsx";\nimport CourseList from "./components/CourseList.jsx";\nimport FavoriteList from "./components/FavoriteList.jsx";\n\nfunction App() {\n  return (\n    <Layout>\n      <SearchForm />\n      <CourseList />\n      <FavoriteList />\n    </Layout>\n  );\n}\n\n// npm run build 可檢查匯入、JSX 和正式建置問題。',
  R28: 'import { BrowserRouter, Route, Routes } from "react-router-dom";\nimport SearchPage from "./pages/SearchPage.jsx";\nimport FavoritePage from "./pages/FavoritePage.jsx";\nimport CourseDetail from "./pages/CourseDetail.jsx";\n\nfunction App() {\n  return (\n    <BrowserRouter>\n      <Routes>\n        <Route path="/" element={<SearchPage />} />\n        <Route path="/favorites" element={<FavoritePage />} />\n        <Route path="/courses/:courseId" element={<CourseDetail />} />\n      </Routes>\n    </BrowserRouter>\n  );\n}',
  G01: 'git init\ngit remote -v\n# 新建的本機儲存庫尚未設定遠端時，第二個命令不會列出任何網址',
  G02: 'git init\ngit config --local user.name "Example Learner"\ngit config --local user.email "you@example.com"\ngit config --show-origin --list',
  G03: 'git status\ngit add src/App.jsx\ngit status',
  G04: 'git commit -m "feat: 新增課程卡片"\ngit log --oneline',
  G05: 'git init\ngit add README.md\ngit commit -m "chore: 建立專案"',
  G06: 'git diff\ngit diff --staged\ngit show --stat HEAD',
  G07: 'git restore src/App.jsx              # 以 index 內容還原工作檔\ngit restore --staged src/App.jsx  # 取消暫存',
  G08: 'git log --oneline -3\ngit revert HEAD~1  # 選項一：新增提交來反轉上一個提交\n# 選項二，請在另一個練習分支獨立執行\n# git reset --soft HEAD~1  # 移動分支，並把變更留在暫存區\n# reset 會改變目前分支參照，執行前先確認工作目錄與團隊協作狀態',
  G09: 'printf "node_modules/\\n.env\\n" >> .gitignore\n# 已追蹤檔案仍需另外取消追蹤',
  G10: 'git status\ngit restore --staged <file>  # 取消暫存\ngit diff  # 先確認工作目錄差異',
  G11: 'git branch\ngit status\n# HEAD 指向目前檢出的分支或提交',
  G12: 'git switch -c feature/search\ngit switch main',
  G13: 'git switch main\ngit merge feature/search',
  G14: 'git status\n# 編輯檔案移除衝突標記並保留正確內容\ngit add src/App.jsx',
  G15: 'git switch -c feature/profile\n# 開發、提交、驗證後再合併至目標分支',
  G16: 'git clone https://github.com/example/app.git\ngit remote -v',
  G17: 'git push -u origin feature/search',
  G18: 'git fetch origin\ngit log --oneline HEAD..origin/main\n# 依團隊設定選擇一種整合策略\ngit pull --rebase origin main\n# 若團隊採用 merge，改用這行\n# git pull --no-rebase origin main',
  G19: 'git push -u origin feature/search\n# 在 GitHub 建立 Pull Request，請團隊審查差異',
  G20: 'name: Deploy to GitHub Pages\non:\n  pull_request:\n  push:\n    branches: [main]\n\npermissions:\n  contents: read\n\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v6\n      - uses: actions/setup-node@v7\n        with:\n          node-version-file: .nvmrc\n      - uses: actions/configure-pages@v5\n        id: pages\n      - run: npm ci\n      - run: npm run build -- --base="${{ steps.pages.outputs.base_path }}/"\n      - uses: actions/upload-pages-artifact@v4\n        with:\n          path: dist\n  deploy:\n    if: github.event_name != \'pull_request\'\n    needs: build\n    runs-on: ubuntu-latest\n    permissions:\n      contents: read\n      pages: write\n      id-token: write\n    environment:\n      name: github-pages\n      url: ${{ steps.deployment.outputs.page_url }}\n    steps:\n      - id: deployment\n        uses: actions/deploy-pages@v4',
};

const officialSources = {
  H: [{ label: 'WHATWG HTML Standard', url: 'https://html.spec.whatwg.org/multipage/' }, { label: 'MDN HTML Learning', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content' }],
  C: [{ label: 'W3C CSS Snapshot', url: 'https://www.w3.org/TR/css/' }, { label: 'MDN CSS Learning', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics' }],
  J: [{ label: 'ECMAScript Language Specification', url: 'https://tc39.es/ecma262/' }, { label: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' }],
  R: [{ label: 'React Learn', url: 'https://react.dev/learn' }],
  G: [{ label: 'Git Documentation', url: 'https://git-scm.com/docs' }],
};

const nodeSources = {
  C04: [{ label: 'CSS Cascading and Inheritance Level 5', url: 'https://www.w3.org/TR/css-cascade-5/' }],
  C08: [{ label: 'CSS Values and Units Level 4', url: 'https://www.w3.org/TR/css-values-4/' }],
  C14: [{ label: 'CSS Positioned Layout Level 3', url: 'https://www.w3.org/TR/css-position-3/' }],
  C23: [{ label: 'CSS Grid Layout Level 2', url: 'https://www.w3.org/TR/css-grid-2/' }],
  G20: [
    { label: 'GitHub Pages publishing source', url: 'https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site' },
    { label: 'GitHub Pages custom workflows', url: 'https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages' },
  ],
};

function getKeyTerms(topic, skillId) {
  const terms = [categoryTerms[skillId[0]], nodeTerms.get(skillId)].filter(Boolean);
  const seen = new Set(terms.map((term) => term.english.toLowerCase()));
  const context = contextualTerms[skillId] ?? {};
  for (const rawTerm of String(topic || '').split(/[、，,;；/]+/u)) {
    const english = rawTerm.trim().replaceAll('`', '');
    const chinese = context[english.toLowerCase()] || glossary.get(english.toLowerCase());
    const key = english.toLowerCase();
    if (!english || !chinese || seen.has(key)) continue;
    terms.push({ english, chinese });
    seen.add(key);
    if (terms.length === 4) break;
  }
  const category = categoryTerms[skillId[0]];
  if (category && !seen.has(category.english.toLowerCase())) {
    terms.unshift(category);
  }
  return terms.slice(0, 5);
}

export function getTutorialTopic(skillId) {
  const terms = nodeTerms.get(skillId);
  return terms?.chinese ?? terms?.[1] ?? skillId;
}

const categoryTeachingGuidance = {
  H: {
    language: 'HTML',
    walkthrough: '先找元素名稱與屬性，再沿縮排確認父子層次，最後檢查內容是否以適當語意呈現。',
    observation: '在瀏覽器檢查 DOM 結構與可見內容，並確認鍵盤或輔助技術能取得有用的名稱和關係。',
    pitfall: '把所有內容都放進泛用容器，容易失去原生元素提供的結構、操作方式或表單語意。',
    practice: '替換範例中的一項內容或屬性，再用瀏覽器檢查 DOM，確認標記、屬性值與內容層級符合需求。',
  },
  C: {
    language: 'CSS',
    walkthrough: '先圈出 selector，再逐條拆解 property 與 value，最後檢查 cascade、版面軸向和容器限制。',
    observation: 'CSS 不會輸出文字。請在開發者工具檢查命中的規則、被覆寫的宣告，以及不同視窗尺寸下的版面。',
    pitfall: '規則命中元素後仍需考慮層疊、特異性、繼承和版面約束，單看 selector 不足以判斷最終樣式。',
    practice: '調整範例中的一項 CSS 宣告，先預測畫面變化，再用開發者工具確認選擇器命中狀況和計算樣式。',
  },
  J: {
    language: 'JavaScript',
    walkthrough: '逐行追蹤變數值、作用域和執行順序。遇到 Promise 或事件時，另外標出結果何時完成以及錯誤從哪裡傳出。',
    observation: '在支援的執行環境觀察 console、回傳值或 DOM 狀態。網路與 DOM 範例需要瀏覽器環境，外部服務回應也可能改變結果。',
    pitfall: '函式呼叫、事件回呼和非同步結果可能在不同時間執行，先追蹤順序再推斷值會更可靠。',
    practice: '替換範例中的一個輸入值，逐步記錄變數、分支與回傳值，再用 console 比對預測結果。',
  },
  R: {
    language: 'JSX / JavaScript',
    walkthrough: '先找資料由 props 或 state 哪裡提供，再追蹤事件處理器和 setter，最後檢查哪些值會讓畫面重新 render。',
    observation: '在 React 開發環境觀察元件樹和畫面狀態。外部資料請求可能受網路、回應內容和取消時機影響。',
    pitfall: 'state 是目前 render 的快照。依賴舊值時要採用合適的更新方式，並避免直接修改既有物件或陣列。',
    practice: '操作範例中的元件、資料或路由，先預測畫面與網址變化，再用 React DevTools 和瀏覽器驗證。',
  },
  G: {
    language: 'Git 命令列',
    walkthrough: '先查看工作目錄與暫存區，再判斷命令會影響工作檔案、index、提交歷史或遠端參照中的哪一部分。',
    observation: '每個 Git 命令都應搭配可觀察的狀態檢查。可用 git status、git diff 和 git log 核對前後差異。',
    pitfall: '不同 Git 命令操作的狀態層不同。先確認目前分支、暫存內容和遠端設定，再執行可能覆蓋或分享變更的命令。',
    practice: '在可丟棄的儲存庫先記錄 status，再執行本節命令，對照 status、diff、log 或部署紀錄的變化。',
  },
};

const codeContexts = {
  H: '把 HTML 片段放在文件的 <body> 中；若範例包含 doctype 和 html，請用完整文件取代測試頁內容。',
  C: '把 CSS 放在樣式檔或 <style> 中，並確認頁面有對應的 HTML 選擇器。用瀏覽器開發者工具查看實際命中的規則與計算後的樣式。',
  J: '純語法範例可在 JavaScript 模組執行。查詢 DOM、處理事件或呼叫 fetch 的片段需放在有相符 HTML 與 API 的瀏覽器頁面。',
  R: '範例使用 React 函式元件和 JSX。先建立 React 專案，將元件放入應用程式入口，並安裝範例使用的套件。',
  G: '可能改動檔案或提交歷史的命令，請先在可丟棄的練習儲存庫測試。執行前確認目前分支和 git status，遠端名稱與路徑也要換成自己的設定。',
};

const nodeCodeContexts = {
  H02: '這是完整 HTML 文件，請整份存成 .html 檔，再用瀏覽器開啟。',
  C10: '上半段是 HTML，下半段 CSS 請放進樣式檔。HTML 負責內容結構，CSS 負責外觀。',
  C26: '請將 hero-image class 加到實際圖片，例如 <img class="hero-image" src="course.jpg" alt="課程畫面">。aspect-ratio 建立 16:9 顯示框，object-fit: cover 會裁切多出的部分。',
  C27: '請將 animated class 加到可用鍵盤操作的連結或按鈕。用滑鼠和 Tab 鍵分別測試，再開啟系統減少動態效果偏好確認動畫與位移都會停用。',
  J25: '先把 HTML 放進頁面，再將 JavaScript 放在 defer 腳本或 DOM 建立完成後執行。',
  J26: '先建立 id 為 output 的段落，再執行 JavaScript。開發者工具可查看更新後的文字和 class。',
  J27: '先建立 id 為 topics 的 ul，再執行 JavaScript。新項目會新增到目前清單最後。',
  J28: '先建立 id 為 save 的按鈕，再執行 JavaScript。點擊後可直接觀察按鈕文字。',
  J29: '先建立表單與 name 為 name 的欄位，再執行 JavaScript。送出時會讀取 FormData 中的欄位值。',
  J30: '先建立 id 為 add 的按鈕和 id 為 count 的 output，再執行 JavaScript。',
  J31: '將 export 範例存成 math.js，再於同一資料夾的另一個 JavaScript 模組使用 import。兩個檔案都要由支援 ES modules 的網頁或建置工具載入。',
  J32: '請在瀏覽器頁面或支援 Web Storage 的環境執行。重新整理頁面後再讀取 progress，可確認字串化的物件仍保存在 localStorage。',
  J33: 'Promise.resolve 用來避免依賴網路，讓你專心觀察 await 如何取得已完成的結果。',
  J34: '此範例需要可回傳 JSON 陣列的 /api/items。服務失敗時會檢查 HTTP 狀態並進入 catch。',
  J36: '此範例需要可回傳 JSON 陣列的 /api/search。搜尋字串先經 encodeURIComponent 編碼，再組成網址。',
  R16: 'WebSocket 範例需要可連線的 WebSocket 伺服器。離開元件或 serverUrl 改變時會關閉舊連線。',
  R15: '此元件已包含兩筆範例課程資料。輸入 HTML 或 CSS 可觀察即時篩選，清空搜尋欄則會重新顯示全部課程。',
  R19: '可將三種 props 分別設為 loading=true、error 文字，或含有 id/title 的 items 陣列，逐一檢查載入、錯誤、空清單與結果畫面。',
  R18: '請在已設定 /api/courses 的 React 專案執行。此範例示範取消請求、HTTP 錯誤、載入狀態及列表 key。',
  R21: '需安裝 react-router-dom，並將 BrowserRouter 放在應用程式最外層。靜態主機也要設定路由回退。',
  R22: '需安裝 react-router-dom，並將 CourseActions 放在 path="/courses/:courseId" 的 Route 中。',
  R27: '此為整合型範例。請先建立並匯出 Layout、SearchForm、CourseList 和 FavoriteList，再由應用程式入口匯入 App。',
  R28: '需安裝 react-router-dom，並提供 SearchPage、FavoritePage 和 CourseDetail 元件及靜態主機路由回退。',
  R20: '請讓同源的 /api/courses?q=... 端點回傳含 id 和 title 的 JSON 陣列。查詢字詞改變時，清理函式會取消前一筆請求。',
  G07: '先確認 git status。git restore 會捨棄工作檔尚未暫存的修改，git restore --staged 只會取消暫存。',
  G08: '這兩個命令會改動版本歷史。只在可丟棄的練習儲存庫執行，並先確認 HEAD~1 指向哪筆提交。',
  G01: '在可丟棄的練習資料夾先執行 git init，再用 git remote -v 檢查遠端清單。尚未加入遠端時，清單會是空的。',
  G16: '請把網址換成你有權限存取的 Git 儲存庫。clone 會在目前目錄建立新的專案資料夾。',
  G18: '先執行 fetch 檢查遠端更新，再依團隊採用的策略選擇 rebase 或 merge，不要連續執行兩種。',
  G20: '將 workflow 存成 .github/workflows/pages.yml，並將 main 換成預設分支。確認 dist/index.html 存在，再到 Settings → Pages 將 Source 設為 GitHub Actions。',
};

const nodeGuidedPractices = {
  H08: '把測試文件放在 /courses/html/，分別測試 ../assets/map.svg 和 /assets/map.svg，確認兩者解析到不同位置。',
  H16: '送出含電子郵件的表單，再檢查提交資料是否包含 name=email；移除 name 後比較提交結果。',
  H17: '在 number 欄位輸入數字、負值和文字，再以 email 欄位輸入格式錯誤的地址，比較瀏覽器驗證。',
  H18: '選取一個方案並勾選兩個主題，確認同名 radio 互斥，而 checkbox 可各自切換。',
  H19: '分別送出空白姓名、一個字和兩個字的姓名，觀察 required 與 minlength 如何阻止提交。',
  H20: '以 Tab 移動到電子郵件欄位，確認 label 可以聚焦欄位，並測試必填與格式驗證。',
  C04: '讓元素同時符合 .card 和 .notice，再逐項檢查來源、級聯層、特異性與宣告順序。',
  C05: '用開發者工具選取 .card.notice，確認實際命中的規則和被覆寫宣告，再調整一項條件驗證結果。',
  C06: '比較 opacity: .5 和 rgba() 背景色，確認第一種也會讓子元素一起變淡。',
  C23: '逐步縮放格線容器，記錄 auto-fit 產生的欄數，並檢查 minmax 最小值與 gap 對欄數的影響。',
  C24: '在寬、窄視窗檢查儀表板，確認每個區域都出現在格線定義中，窄螢幕時側欄不會擠壓主內容。',
  C25: '將視窗寬度調到 48rem 斷點前後，確認卡片從單欄切換成三欄，並檢查文字沒有溢出。',
  C28: '將視窗調到 48rem 斷點前後，確認頁面從單欄切換為側欄加主內容，並檢查窄螢幕內容沒有溢出。',
  J01: '在 HTML 文件載入 app.js 前後比較 console 輸出，再移除或改錯 script 路徑，觀察主控台如何回報問題。',
  J17: '先讀取已宣告但尚未初始化的 let，再讀取未宣告名稱，依堆疊位置比較兩種 ReferenceError 的原因。',
  J34: '分別測試成功、404 和無效 JSON 回應，記錄 response.ok、解析結果和進入的錯誤處理分支。',
  J35: '讓 save 分別回傳已完成與 rejected Promise，測試有無 await 時 catch 和 finally 的執行情況。',
  J36: '測試含特殊字元的搜尋、HTTP 失敗、空結果和重複收藏，逐一確認畫面與 localStorage。',
  R20: '測試有效、空白和無結果查詢，再快速連續輸入兩個字詞，確認畫面只採用最新回應。',
  G01: '在空資料夾執行 git init 和 git remote -v，再加入遠端網址，觀察本機儲存庫與遠端設定的差異。',
  G09: '將未追蹤的 .env 加入忽略規則，再用 git status 核對；已追蹤檔案另測試從索引移除的步驟。',
  G20: '先確認 build job 在 Pull Request 上通過，合併到預設分支後再查看 artifact 和 deploy job。若頁面資源出現 404，核對 Pages 的 base path 與 dist 產物。',
  R21: '分別開啟首頁與課程列表網址，確認每個 path 呈現對應元件，並用瀏覽器上一頁和下一頁測試導覽。',
  R22: '直接開啟一個課程網址，確認 route parameter 與畫面中的課程一致，再測試返回列表連結。',
  R23: '將 Context Provider 的 theme 從 light 改成 dark，確認所有使用 useContext 的元件同步更新。',
  R24: '分別開啟 /products、/products/42 和不存在的商品網址，確認列表、明細與未找到狀態。',
  R27: '執行 npm run build，依序檢查缺少的匯入、元件組合與建置輸出，再確認 dist/index.html 已產生。',
  R28: '依序開啟 /、/favorites 和 /courses/42，確認網址與畫面元件相符，並測試重新整理後仍能載入該路由。',
};

const nodeExpectedObservations = {
  J02: '主控台依序顯示 1 和「小美」。score 綁定可以重新指定，learner 綁定不能指向另一個物件，但其屬性可以改變。',
  J07: '0 || 5 的結果是 5，0 && 5 的結果是 0，0 === false 則是 false。兩個邏輯運算子會回傳運算元。',
  J11: '主控台只印出 1 和 3。i 增加到 2 時 continue 會跳過本輪後續的 console.log。',
  J17: 'let accountId 初始化前讀取會因暫時性死區拋出 ReferenceError；未宣告的 missingAccountId 也會拋出 ReferenceError，但原因是找不到綁定。',
  J23: 'first 是 1、others 是 [2, 3]。更新後的物件名稱是小安，原 profile 仍保留小美。',
  J21: '點號和中括號兩種寫法都能讀取物件屬性。主控台會印出「小安 90」。',
  J22: 'filter 先留下至少 60 分的項目，map 再將每個分數加 5。主控台會印出 [85, 100]。',
  J24: 'filter 會建立只含價格低於 10 的新陣列。主控台會印出「筆記本」，原 products 陣列不變。',
  J25: 'heading 取得 h1 元素，buttons 是按鈕節點集合。範例會印出「課程 1」。',
  J26: '段落文字改為「已完成」，並新增 success class。',
  J27: '清單新增 CSS 項目，原本的 HTML 項目仍保留。',
  J28: '按鈕被點擊後文字改為「已儲存」。currentTarget 指向註冊事件處理器的按鈕。',
  J29: '送出時瀏覽器不會重新載入頁面，主控台會印出小安。FormData 只收集有 name 的欄位。',
  J30: '每點擊一次，count 加一，output 也更新為新的數字字串。',
  J33: 'load 會等待 Promise 完成，then 收到字串「資料已準備好，可以顯示畫面」。',
  J34: 'fetch 回傳 Promise<Response>。成功時先確認 response.ok，再以 await response.json() 解析資料；404 或 500 需自行轉成錯誤並由 catch 處理。',
  J35: 'save 回傳 rejected Promise。await 使拒絕進入 catch，finally 無論成功或失敗都會關閉載入狀態。',
  J36: '查詢字串先編碼，再檢查 HTTP 回應並篩選商品。成功會更新結果清單，點擊收藏會同步更新 localStorage 和收藏清單。',
  R07: '畫面會依序顯示 HTML 和 CSS。每個 li 都以穩定且唯一的 item.id 作為 key。',
  R15: '初始畫面顯示兩筆課程。輸入 html 會只留下 HTML 課程，輸入不符合的文字會顯示找不到課程。',
  R09: '點擊後 setter 排程新 render，按鈕文字顯示更新後的次數。',
  R11: '每次呼叫 addTwo 都增加兩次，因函式更新會依序取得最新的前一個狀態。',
  R12: '點擊後 id 為 a 的項目會以新物件標記完成，其他項目保持原值。',
  R13: '輸入框 value 由 email state 控制。輸入事件呼叫 setter 後，React 以新 state 再次渲染。',
  R17: 'query 改變時先清除前一個計時器，停止輸入 300 毫秒後才更新 readyQuery。',
  R18: '畫面依序處理載入、錯誤或課程清單。元件卸載時取消未完成請求，避免舊回應更新畫面。',
  R25: '按鈕會將鍵盤焦點移到輸入框。ref.current 的變化本身不會觸發 render。',
  G03: '第一次 status 顯示檔案未追蹤。git add 後第二次 status 顯示已暫存，但尚未建立 commit。',
  G07: 'restore --staged 讓檔案回到未暫存狀態。一般 restore 則用暫存區版本覆寫工作檔。',
  G08: 'revert 產生新的反向提交。reset --soft 將分支移回上一筆提交，變更保留在暫存區。',
  G18: 'fetch 後可用 HEAD..origin/main 檢視本機尚未包含的遠端提交。pull 再依選定策略整合。',
};

const detailedNodeExpectedObservations = {
  H01: '頁面顯示「學習筆記」標題和一段說明文字；HTML 提供內容，其他技術負責外觀與互動。',
  H02: '瀏覽器分頁標題為「首頁」，頁面內顯示同名 h1。lang 和 charset 提供文件語言與編碼資訊。',
  H03: '頁面顯示段落和粗體重要文字，HTML 註解只留在原始碼中，不會出現在畫面。',
  H04: 'h1 是文章主標題，h2 是下層章節標題。strong 表示重要性，em 表示語氣強調。',
  H05: '圖片會依 src 載入，alt 提供替代文字。img 是 void element，沒有結束標籤。',
  H06: 'ol 會把操作步驟編號，ul 會列出不要求先後順序的項目。',
  H07: '第一個連結前往課程路徑，第二個連結移到同頁 id 為 faq 的區段。',
  H08: '從 /courses/html/index.html 解析 ../assets/map.svg 會指向 /courses/assets/map.svg。',
  H09: '圖片替代文字說明照片用途，影片顯示原生控制項供使用者操作。',
  H10: 'article 將可獨立閱讀的文章內容成組，圖片替代文字說明流程圖的用途。',
  H11: 'div 與 span 只提供一般容器，需由 class 或周邊語意說明用途。',
  H12: 'header、nav、main 和 footer 建立頁面地標，article 表示可獨立閱讀的內容。',
  H13: 'caption 說明資料表目的，scope=col 將欄標題關聯到對應資料。',
  H14: '標題層級建立內容大綱，alt 讓本週完成數據不只靠圖片傳達。',
  H15: 'aria-labelledby 把 section 的名稱連到學習目標標題，main 表示主要內容。',
  H16: '送出時電子郵件欄位會以 email 名稱提交。required 和 type=email 提供原生驗證。',
  H17: 'age 欄位只接受數字並套用最小值和整數步進，email 欄位提供電子郵件輸入語意。',
  H18: '同名 radio 只能選一個方案；checkbox 可獨立勾選 HTML 主題。',
  H19: '姓名少於兩個字元或留空時，瀏覽器會阻止表單提交並提示修正。',
  H20: 'label 與輸入欄位建立可辨識關聯，required 和 email 型別提供原生驗證。',
  C01: '.card 同時套用文字色和內距；HTML 需連結 site.css 才會載入這些規則。',
  C02: '段落文字變深灰，notice 類別套用粗體，main-title 識別碼套用深藍文字色。',
  C03: '所有 .menu 內連結變深藍，直接子連結另外加粗，滑鼠停留在按鈕時降低不透明度。',
  C04: '同時符合 card 和 notice 的元素會採用特異性較高的深藍色宣告。',
  C05: '除錯時先確認元素符合 .card.notice，再查看層疊來源、特異性和後出現的宣告。',
  C06: '警示文字為深紅色，背景為淡紅色。調整 opacity 會連同子元素一起變淡。',
  C07: '段落採無襯線字體、1rem 字級與 1.6 倍行高，文字依書寫方向起始處對齊。',
  C08: '根字級為 16px，因此 1rem 以根字級為參考；80vw 依視窗寬度計算。',
  C09: '卡片出現灰色細邊框、圓角和柔和陰影，陰影不會改變元素盒模型尺寸。',
  C10: 'HTML 保留課程結構，CSS 對 card 加上邊框與內距，修改樣式不必改內容標記。',
  C11: 'border-box 讓 20rem 包含 padding 和 border，卡片實際外寬維持 20rem。',
  C12: 'item 可同列顯示並保有寬度，hidden 設為 none 後不參與版面配置。',
  C13: '內容區不超過 60rem，窄視窗時寬度縮小，長字串可以在需要處換行。',
  C14: 'badge 以最近的 positioned ancestor .card 為參照，貼齊其區塊起點和行內末端。',
  C15: 'badge 相對 card 內縮半個 rem；nav 捲動經過時會黏在視窗頂端。',
  C16: 'row 的主軸沿水平方向，交叉軸沿垂直方向。',
  C17: '卡片先沿水平方向排列，空間不足時換到下一列。',
  C18: '工具列項目沿主軸分散，交叉軸置中，項目之間至少保留 1rem 間距。',
  C19: '每個項目以 14rem 作起始尺寸參考，剩餘空間會依 grow 與 shrink 計算。',
  C20: '卡片沿 Flex 主軸排列，窄時換行，並保留固定 gap；每張卡片可以彈性伸縮。',
  C21: 'Grid 建立兩欄，第二欄寬度是第一欄的兩倍，欄間留出 1rem。',
  C22: 'nav 和 main 依 grid-area 放入命名區域，區域名稱必須對得上版面定義。',
  C23: '欄數會依可用空間自動調整，每欄不小於 14rem，剩餘空間平均分配。',
  C24: '儀表板建立固定側欄與彈性主內容欄，命名區域說明兩者位置。',
  C25: '窄視窗顯示單欄，視窗至少 48rem 時改為三欄。',
  C26: '標題字級會隨視窗在 1.5rem 到 3rem 之間變化。圖片保持 16:9 顯示框，object-fit: cover 會填滿框並裁切溢出的部分。',
  C27: '滑鼠或鍵盤焦點會讓元素上移並以外框提示焦點。偏好減少動態效果時，不會播放轉場也不會位移。',
  C28: '窄視窗採單欄版面，達到 48rem 後才加入側欄。',
  J01: 'defer 會等 HTML 解析完成後再執行 app.js，主控台顯示「頁面已載入」。',
  J02: '主控台依序顯示 1 和「小美」。score 綁定可以重新指定，learner 綁定不能重綁，但其屬性可變。',
  J03: '字串與數字回傳對應型別名稱；typeof null 因歷史相容性回傳 object。',
  J04: 'Number 將字串 3 轉成數字，乘以 2 後結果為 6。',
  J05: '範本字面值把 name 插入問候句，includes 回傳 true。',
  J06: 'total 先從 2 增加 3，最後印出 5。',
  J07: '0 || 5 回傳 5，0 && 5 回傳 0，0 === false 回傳 false。',
  J08: 'score 為 82，大於等於 80，因此印出「通過」。',
  J09: 'day 是 Mon，條件運算式把 label 設為「週一」。',
  J10: '迴圈依序印出 0、1、2，i 小於 3 時才進入下一輪。',
  J11: '主控台印出 1 和 3；i 等於 2 時 continue 跳過本輪列印。',
  J12: '累加器 total 從 0 加上 70 和 90，最後為 160。',
  J13: '呼叫 greet("小安") 會回傳「你好，小安」。',
  J14: '呼叫 add(2, 3) 把兩個引數傳給 left 和 right，回傳 5。',
  J15: 'show 回傳「函式作用域」並印出。message 在函式外無法直接存取。',
  J16: 'double(3) 會回傳 6；label 會將傳入值轉成字串。',
  J17: 'let accountId 初始化前的讀取因暫時性死區拋出 ReferenceError；未宣告名稱也會拋出 ReferenceError，但原因是找不到綁定。',
  J18: 'formatPrice(12) 會回傳 $12.00，toFixed(2) 保留兩位小數。',
  J19: 'values 是 [1, 2, 3]，copy 是新的 [1, 2] 陣列。',
  J20: 'for...of 依序走訪陣列值，主控台印出小安和小美。',
  J21: '主控台印出「小安 90」。點記法和中括號記法都能讀取物件屬性。',
  J22: '先留下原始分數至少 60 的項目，再各加 5，得到 [85, 100]。',
  J23: 'first 為 1、others 為 [2, 3]；新物件名稱為小安，原物件仍是小美。',
  J24: 'filter 留下價格低於 10 的商品，因此只有第一件商品符合。',
  J25: 'heading 取得 h1，buttons 是按鈕節點集合，主控台印出「課程 1」。',
  J26: '段落文字改為「已完成」，並新增 success class。',
  J27: '清單新增 CSS 項目，原本的 HTML 項目仍保留。',
  J28: '按下按鈕後文字變成「已儲存」，currentTarget 是註冊事件的按鈕。',
  J29: '送出不會重新載入頁面，FormData 讀取 name 欄位後印出小安。',
  J30: '每次點擊都增加 count 並更新 output 文字。',
  J31: 'add 可由另一個模組具名匯入，add(2, 3) 的回傳值為 5。',
  J32: '物件先轉成 JSON 字串存入 localStorage，再從字串解析回 JavaScript 物件。',
  J33: 'await 等 Promise 完成，then 收到並印出「資料已準備好，可以顯示畫面」。',
  J34: 'fetch 回傳 Promise<Response>。成功時先檢查 response.ok，再 await response.json()；404 或 500 通常仍會回傳 Response，程式需自行拋錯並處理。',
  J35: 'save 回傳 rejected Promise。await 讓拒絕進入 catch，finally 在成功或失敗後都會關閉載入狀態。',
  J36: '查詢字串先編碼，再檢查 HTTP 回應並篩選商品。成功更新結果清單，收藏操作會同步更新 localStorage 和畫面。',
  R01: 'App 回傳標題元素，React 將「課程首頁」渲染到畫面。',
  R02: '父層傳入的 name 顯示在 h1，className 會輸出為 HTML class 屬性。',
  R03: 'CourseCard 以 article 呈現標題，方便後續獨立重用。',
  R04: 'name 顯示成小標題，父層提供的 children 顯示在其後。',
  R05: '元件從 product prop 讀取商品名稱和價格，兩者會顯示於卡片。',
  R06: 'isReady 為 true 時顯示測驗內容，否則顯示尚未開放提示。',
  R07: '畫面依序顯示 HTML 和 CSS，每個 li 使用穩定唯一的 item.id 作為 key。',
  R08: '點擊按鈕後呼叫 handleClick，主控台印出「已儲存」。',
  R09: '點擊後 setter 排程新 render，按鈕顯示更新後的次數。',
  R10: '每次點擊會切換 saved，按鈕文字在收藏與已收藏之間改變。',
  R11: '呼叫 addTwo 一次會將 count 增加 2，函式更新會取得最新狀態。',
  R12: '點擊後 id 為 a 的項目以新物件標記 done，其他項目不變。',
  R13: '輸入值由 email state 控制，輸入事件透過 setter 更新後重新渲染。',
  R14: '輸入值存在父層，SearchBox 透過 props 顯示並回報變更。',
  R15: '初始畫面列出兩筆課程。輸入 html 只顯示 HTML 文件結構，輸入 css 只顯示 CSS 選擇器；沒有符合項目時顯示「找不到符合的課程」。visibleTasks 由 query 推導，不需另外同步一份 state。',
  R16: 'serverUrl 改變或元件卸載時清除舊 WebSocket；連線事件更新顯示狀態。',
  R17: 'query 改變就取消前一個計時器，停止輸入 300 毫秒後更新 readyQuery。',
  R18: '畫面呈現載入、錯誤或課程清單；卸載時取消請求以免舊回應更新畫面。',
  R19: '依序處理 loading、error、空清單和有資料四種互斥畫面狀態。',
  R20: '輸入查詢字詞後，元件會向 /api/courses?q=... 取得清單。依回應顯示結果、空資料或錯誤狀態，查詢改變時取消前一筆請求。',
  R21: '根路徑顯示首頁，/courses 顯示課程列表；網址由路由規則選出元件。',
  R22: 'courseId 從目前路由取得，連結前往課程路徑，按鈕導回列表。',
  R23: 'Provider 傳入 dark，Page 透過 useContext 讀到並輸出該佈景。',
  R24: '/products 顯示列表，/products/:id 對應單一商品詳細頁。',
  R25: '點擊按鈕會將焦點移到輸入框；ref.current 更新不會觸發 render。',
  R26: '自訂 Hook 封裝布林 state 和切換函式，FavoriteButton 可直接重用。',
  R27: 'App 由 Layout 組合三個功能元件，npm run build 可檢查匯入與建置。',
  R28: '三條路由分別呈現搜尋、收藏和課程細節頁，網址由 BrowserRouter 管理。',
  G01: 'git init 建立本機版本儲存庫。尚未設定遠端時，git remote -v 不會列出網址；GitHub 託管遠端儲存庫並提供協作服務。',
  G02: '在儲存庫中執行 git config --local，只修改這個專案的作者資訊。--global 設定則套用到使用者的其他儲存庫。',
  G03: '第一次 status 顯示未追蹤檔案，add 後檔案進入暫存區，尚未 commit。',
  G04: 'commit 建立一筆版本快照，log --oneline 顯示精簡提交紀錄。',
  G05: 'README 進入暫存區後建立第一筆提交，提交訊息說明變更內容。',
  G06: 'diff 顯示工作檔差異，diff --staged 顯示暫存差異，show 查看 HEAD 摘要。',
  G07: 'restore --staged 取消暫存；一般 restore 會以暫存區內容覆寫工作檔。',
  G08: 'revert 新增反向提交。reset --soft 是另一種選擇，移動參照並保留暫存內容。',
  G09: '新增規則可忽略 node_modules 和 .env；已追蹤檔案仍會出現在版本差異。',
  G10: '先檢查 status，取消不想提交的暫存項目，再檢查剩餘工作差異。',
  G11: 'branch 列出本機分支，status 顯示目前檢出位置，HEAD 指向目前分支或提交。',
  G12: 'switch -c 建立並切換至 feature/search，第二個命令再切回 main。',
  G13: '在 main 執行 merge，把 feature/search 的提交整合到目前分支。',
  G14: '先查看衝突狀態，手動保留正確內容並移除標記，再 add 解決後的檔案。',
  G15: '功能分支隔離變更；驗證完成後才把提交整合到指定目標分支。',
  G16: 'clone 複製遠端儲存庫，remote -v 顯示遠端名稱和網址。',
  G17: 'push 將 feature/search 的提交送到 origin，-u 設定後續追蹤關係。',
  G18: 'fetch 更新遠端追蹤參照，log 可檢查差異，再按團隊策略擇一整合。',
  G19: '推送功能分支後開 Pull Request，讓團隊查看差異並提出審查意見。',
  G20: '建置完成後，GitHub Pages 會依專案設定的發布來源更新網站，來源可為 GitHub Actions 工作流程或指定分支與資料夾；實際結果需查看部署紀錄。',
};

const nodeCodeLanguages = {
  C10: 'HTML + CSS',
  J25: 'HTML + JavaScript',
  J26: 'HTML + JavaScript',
  J27: 'HTML + JavaScript',
  J28: 'HTML + JavaScript',
  J29: 'HTML + JavaScript',
  J30: 'HTML + JavaScript',
};

const nodeCodeWalkthroughs = {
  R21: '逐條對照 Routes 中的 path 和 element，再把瀏覽器網址對應到應顯示的元件。',
  R22: '先從網址讀出 route parameter，再確認 useParams 取得的值如何傳給課程元件。',
  R23: '從 Provider 找到 context value，再追蹤 useContext 的元件如何使用該值呈現畫面。',
  R24: '比較固定路徑與含參數路徑，確認網址中的商品 ID 對應到明細頁。',
  R27: '先追蹤入口檔匯入哪些元件，再執行建置並核對錯誤訊息與輸出檔案。',
  R28: '逐條對照三個 path 和對應的頁面元件，再以網址列測試首頁、收藏頁和課程明細頁。',
};

function polishTeachingText(value) {
  return String(value ?? '')
    .replace(/([\p{Script=Han}])([A-Za-z0-9])/gu, '$1 $2')
    .replace(/([A-Za-z0-9])([\p{Script=Han}])/gu, '$1 $2')
    .replace(/；/gu, '，')
    .replace(/\s+([，。！？])/gu, '$1')
    .replace(/([。！？])\s+(?=\S)/gu, '$1')
    .replace(/([。！？])(?:\s*[。！？])+/gu, '$1')
    .trim();
}

export function buildTutorial(skill, { previousTitle = null, nextTitle = null } = {}) {
  const skillId = skill?.skillId;
  const concept = learningConcepts.get(skillId);
  if (!concept || !examples[skillId]) return null;

  const title = skill.title;
  const topic = skill.topic || skill.learningItems?.join('、') || title;
  const trackName = skill.category || skill.categoryName || skillId[0];
  const pathText = previousTitle
    ? `本節承接「${previousTitle}」，接著練習「${title}」${nextTitle ? `。完成後可繼續「${nextTitle}」。` : '，完成這條學習路線。'}`
    : `從 ${trackName} 基礎開始，先理解「${topic}」，再透過範例練習${nextTitle ? `，之後接續「${nextTitle}」。` : '。'}`;
  const guidance = categoryTeachingGuidance[skillId[0]];
  const practiceText = nodeGuidedPractices[skillId] ?? guidance.practice;
  const expectedObservation = detailedNodeExpectedObservations[skillId]
    ?? nodeExpectedObservations[skillId]
    ?? guidance.observation;
  const codeWalkthroughByCategory = {
    H: '先辨認標籤和屬性，再沿縮排確認元素關係。接著對照實際內容，檢查標記是否符合語意。',
    C: '先確認選擇器會套用到哪些元素，再逐條讀取屬性和值。結果不同時，查看瀏覽器中命中的規則及被覆寫的宣告。',
    J: '依程式順序追蹤輸入、變數和回傳值。若有事件或 Promise，另外標出回呼何時執行，以及錯誤如何傳遞。',
    R: '先找出資料來自 props、state 或 API，再追蹤事件或 Effect 如何更新狀態，最後核對 React 重新渲染的畫面。',
    G: '逐行追蹤命令影響工作目錄、暫存區、提交歷史或遠端設定中的哪一處，再用 status、diff、log 或 remote 核對結果。',
  };
  const codeWalkthrough = `${nodeCodeWalkthroughs[skillId] ?? codeWalkthroughByCategory[skillId[0]]} 範例中可觀察到，${expectedObservation}`;

  return {
    skillId,
    status: 'published',
    version: 'v2.4-2026-12',
    label: `${trackName} / ${skillId}`,
    title,
    description: polishTeachingText(skill.description),
    learningObjective: polishTeachingText(topic),
    lessons: [
      `本節核心觀念是${concept}`,
      `學習順序是${pathText}`,
      `閱讀範例時，${codeWalkthrough}`,
      `動手驗證時，${practiceText}`,
    ].map(polishTeachingText),
    learningPoints: [
      `先辨認「${getTutorialTopic(skillId)}」的需求，再選擇對應的語法或命令。`,
      `核心規則是${concept}`,
      `驗證時，${expectedObservation}`,
    ].map(polishTeachingText),
    keyTerms: getKeyTerms(topic, skillId).map((term) => ({
      ...term,
      english: polishTeachingText(term.english),
      chinese: polishTeachingText(term.chinese),
      description: polishTeachingText(term.description),
    })),
    codeExample: examples[skillId],
    codeLanguage: nodeCodeLanguages[skillId] ?? guidance.language,
    codeContext: polishTeachingText(nodeCodeContexts[skillId] ?? codeContexts[skillId[0]]),
    codeWalkthrough: polishTeachingText(codeWalkthrough),
    expectedObservation: polishTeachingText(expectedObservation),
    commonPitfall: polishTeachingText(nodeTeachingPitfalls[skillId] ?? guidance.pitfall),
    guidedPractice: polishTeachingText(nodeGuidedPractices[skillId] ?? guidance.practice),
    sourceRefs: [...officialSources[skillId[0]], ...(nodeSources[skillId] ?? [])],
  };
}

export function isTutorialReady(tutorial) {
  return Boolean(
    tutorial
    && tutorial.status === 'published'
    && typeof tutorial.skillId === 'string'
    && tutorial.skillId.length > 0
    && Array.isArray(tutorial.lessons)
    && tutorial.lessons.length >= 3
    && tutorial.lessons.every((lesson) => typeof lesson === 'string' && lesson.trim())
    && Array.isArray(tutorial.learningPoints)
    && tutorial.learningPoints.length >= 2
    && Array.isArray(tutorial.keyTerms)
    && tutorial.keyTerms.length >= 1
    && tutorial.keyTerms.every((term) => term.english && term.chinese)
    && typeof tutorial.codeExample === 'string'
    && tutorial.codeExample.trim().length > 0
    && typeof tutorial.codeContext === 'string'
    && tutorial.codeContext.trim().length > 0
    && typeof tutorial.codeWalkthrough === 'string'
    && tutorial.codeWalkthrough.trim().length > 0
    && typeof tutorial.expectedObservation === 'string'
    && tutorial.expectedObservation.trim().length > 0
    && typeof tutorial.commonPitfall === 'string'
    && tutorial.commonPitfall.trim().length > 0
    && typeof tutorial.guidedPractice === 'string'
    && tutorial.guidedPractice.trim().length > 0
    && Array.isArray(tutorial.sourceRefs)
    && tutorial.sourceRefs.length > 0,
  );
}

export const tutorialSkillCount = Object.keys(examples).length;
