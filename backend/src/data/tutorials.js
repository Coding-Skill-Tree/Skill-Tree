import { learningConcepts } from './learning-content.js';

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
  H16: '<form action="/contact" method="post"><label for="email">Email</label><input id="email" name="email" type="email"></form>',
  H17: '<label for="age">年齡</label><input id="age" name="age" type="number" min="0">',
  H18: '<label><input type="radio" name="plan" value="basic"> 基礎</label>\n<label><input type="checkbox" name="topics" value="html"> HTML</label>',
  H19: '<label for="name">姓名</label><input id="name" name="name" required minlength="2">',
  H20: '<main><h1>關於我</h1><form><label for="email">Email</label><input id="email" type="email" required><button>送出</button></form></main>',
  C01: '/* site.css */\n.card { color: #223; padding: 1rem; }\n/* HTML: <link rel="stylesheet" href="site.css"> */',
  C02: 'p { color: #333; }\n.notice { font-weight: 700; }\n#main-title { color: navy; }',
  C03: '.menu a { color: navy; }\n.menu > a { font-weight: 700; }\nbutton:hover { opacity: .8; }',
  C04: '.card { color: #333; }\n.card.notice { color: navy; }',
  C05: '/* 先確認選擇器有匹配，再檢查來源、cascade layer、specificity 和順序 */\n.card.notice { color: navy; }',
  C06: '.alert { color: #7a1f1f; background-color: #fff2f2; }',
  C07: 'p { font-family: sans-serif; font-size: 1rem; line-height: 1.6; text-align: start; }',
  C08: ':root { font-size: 16px; }\n.card { padding: 1rem; width: 80vw; }',
  C09: '.card { border: 1px solid #ccd; border-radius: .5rem; box-shadow: 0 2px 8px #0002; }',
  C10: '<article class="card"><h2>課程</h2><p>說明</p></article>\n/* 外觀規則放在 CSS */',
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
  C26: '.title { font-size: clamp(1.5rem, 4vw, 3rem); }\nimg { max-width: 100%; height: auto; object-fit: cover; }',
  C27: 'button:focus-visible { outline: 3px solid royalblue; }\n@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: .01ms !important; } }',
  C28: '.page { display: grid; grid-template-columns: 1fr; }\n@media (min-width: 48rem) { .page { grid-template-columns: 16rem 1fr; } }',
  J01: '<script src="app.js" defer></script>\n// app.js\nconsole.log("頁面已載入");',
  J02: 'let score = 0;\nconst learner = { name: "Yu" };\nscore += 1; // const 可重新指定物件屬性，但不能重綁 learner',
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
  J15: 'function show() {\n  const message = "函式作用域";\n  return message;\n}',
  J16: 'const double = (number) => number * 2;\nconst label = (value) => { return String(value); };',
  J17: 'try {\n  JSON.parse("{");\n} catch (error) {\n  console.error(error.name); // SyntaxError\n}',
  J18: 'function formatPrice(amount) { return `$${amount.toFixed(2)}`; }\nformatPrice(12);',
  J19: 'const values = [1, 2];\nvalues.push(3);\nconst copy = values.slice(0, 2);',
  J20: 'for (const learner of ["小安", "小美"]) console.log(learner);',
  J21: 'const learner = { name: "小安", score: 90 };\nlearner.name;\nlearner["score"];',
  J22: 'const scores = [55, 80, 95];\nconst passing = scores.filter((score) => score >= 60).map((score) => score + 5);',
  J23: 'const [first, ...others] = [1, 2, 3];\nconst updated = { ...profile, name: "小安" };',
  J24: 'const products = [{ price: 5 }, { price: 12 }];\nconst affordable = products.filter((item) => item.price < 10);',
  J25: 'const heading = document.querySelector("h1");\nconst buttons = document.querySelectorAll("button");',
  J26: 'const output = document.querySelector("#output");\noutput.textContent = "完成";\noutput.classList.add("success");',
  J27: 'const item = document.createElement("li");\nitem.textContent = "HTML";\ndocument.querySelector("ul").append(item);',
  J28: 'button.addEventListener("click", (event) => {\n  console.log(event.currentTarget);\n});',
  J29: 'form.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log(new FormData(event.currentTarget));\n});',
  J30: 'let count = 0;\nbutton.addEventListener("click", () => {\n  count += 1; output.textContent = String(count);\n});',
  J31: 'export function add(a, b) { return a + b; }\n// 另一個檔案：import { add } from "./math.js";',
  J32: 'localStorage.setItem("progress", JSON.stringify({ count: 3 }));\nconst data = JSON.parse(localStorage.getItem("progress"));',
  J33: 'async function load() {\n  const response = await fetch("/api/items");\n  return response;\n}',
  J34: 'const response = await fetch("/api/items");\nif (!response.ok) throw new Error("HTTP 請求失敗");\nconst items = await response.json();',
  J35: 'try { await save(); }\ncatch (error) { showError(error.message); }\nfinally { setLoading(false); }',
  J36: 'async function search(query) {\n  const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);\n  if (!response.ok) throw new Error("搜尋失敗");\n  return response.json();\n}',
  R01: 'function App() { return <h1>課程首頁</h1>; }\nexport default App;',
  R02: 'function Title({ name }) {\n  return <><h1 className="title">{name}</h1><p>歡迎</p></>;\n}',
  R03: 'function CourseCard() {\n  return <article><h2>HTML 入門</h2></article>;\n}',
  R04: 'function Greeting({ name, children }) {\n  return <section><h2>{name}</h2>{children}</section>;\n}',
  R05: 'function ProductCard({ product }) {\n  return <article><h2>{product.name}</h2><p>{product.price}</p></article>;\n}',
  R06: 'return isReady ? <Quiz /> : <p>尚未開放</p>;',
  R07: 'items.map((item) => <li key={item.id}>{item.name}</li>);',
  R08: 'function SaveButton() {\n  function handleClick() { console.log("已儲存"); }\n  return <button onClick={handleClick}>儲存</button>;\n}',
  R09: 'const [count, setCount] = useState(0);\n<button onClick={() => setCount(count + 1)}>{count}</button>',
  R10: 'const [saved, setSaved] = useState(false);\n<button onClick={() => setSaved(!saved)}>{saved ? "已收藏" : "收藏"}</button>',
  R11: 'setCount((previousCount) => previousCount + 1);',
  R12: 'setItems((items) => items.map((item) =>\n  item.id === id ? { ...item, done: true } : item));',
  R13: '<input value={email} onChange={(event) => setEmail(event.target.value)} />',
  R14: 'function Parent() {\n  const [query, setQuery] = useState("");\n  return <SearchBox value={query} onChange={setQuery} />;\n}',
  R15: 'const visibleTasks = tasks.filter((task) =>\n  task.title.toLowerCase().includes(query.toLowerCase()));',
  R16: 'useEffect(() => {\n  const connection = connect(serverUrl);\n  return () => connection.disconnect();\n}, [serverUrl]);',
  R17: 'useEffect(() => {\n  const timer = setTimeout(run, delay);\n  return () => clearTimeout(timer);\n}, [delay]);',
  R18: 'useEffect(() => {\n  fetch("/api/courses").then((response) => response.json()).then(setCourses);\n}, []);',
  R19: 'if (loading) return <p>載入中…</p>;\nif (error) return <p role="alert">{error}</p>;\nif (!items.length) return <p>目前沒有資料</p>;',
  R20: 'const results = items.filter((item) =>\n  item.title.toLowerCase().includes(query.toLowerCase()));',
  R21: '<BrowserRouter><Routes><Route path="/" element={<Home />} /></Routes></BrowserRouter>',
  R22: 'const { courseId } = useParams();\nconst navigate = useNavigate();\n<Link to={`/courses/${courseId}`}>查看</Link>',
  R23: 'const ThemeContext = createContext("light");\n<ThemeContext.Provider value="dark"><Page /></ThemeContext.Provider>',
  R24: '<Routes><Route path="/products" element={<List />} /><Route path="/products/:id" element={<Detail />} /></Routes>',
  R25: 'const inputRef = useRef(null);\n<input ref={inputRef} />\n<button onClick={() => inputRef.current.focus()}>搜尋</button>',
  R26: 'function useToggle(initialValue = false) {\n  const [value, setValue] = useState(initialValue);\n  return [value, () => setValue((current) => !current)];\n}',
  R27: 'function App() { return <Layout><CourseList /></Layout>; }\n// 以元件職責拆分畫面並執行 npm run build',
  R28: 'function App() {\n  return <Router><SearchPage /><FavoritesPage /></Router>;\n}',
  G01: 'git init\n# Git 管理本機版本；GitHub 提供遠端託管與協作功能',
  G02: 'git config --global user.name "Yu"\ngit config --global user.email "yu@example.com"\ngit init',
  G03: 'git status\ngit add src/App.jsx\ngit status',
  G04: 'git commit -m "feat: 新增課程卡片"\ngit log --oneline',
  G05: 'git init\ngit add README.md\ngit commit -m "chore: 建立專案"',
  G06: 'git diff\ngit diff --staged\ngit show --stat HEAD',
  G07: 'git restore src/App.jsx              # 以 index 內容還原工作檔\ngit restore --staged src/App.jsx  # 取消暫存',
  G08: 'git revert <commit>  # 以新提交反轉\ngit reset --soft HEAD~1  # 移動分支並保留 index',
  G09: 'printf "node_modules/\\n.env\\n" >> .gitignore\n# 已追蹤檔案仍需另外取消追蹤',
  G10: 'git status\ngit restore --staged <file>  # 取消暫存\ngit diff  # 先確認工作目錄差異',
  G11: 'git branch\ngit status\n# HEAD 指向目前檢出的分支或提交',
  G12: 'git switch -c feature/search\ngit switch main',
  G13: 'git switch main\ngit merge feature/search',
  G14: 'git status\n# 編輯檔案移除衝突標記並保留正確內容\ngit add src/App.jsx',
  G15: 'git switch -c feature/profile\n# 開發、提交、驗證後再合併至目標分支',
  G16: 'git clone https://github.com/example/app.git\ngit remote -v',
  G17: 'git push -u origin feature/search',
  G18: 'git fetch origin\ngit log --oneline HEAD..origin/main\ngit pull --ff-only',
  G19: 'git push -u origin feature/search\n# 在 GitHub 建立 Pull Request，請團隊審查差異',
  G20: 'git push origin main\n# GitHub Pages 部署來源依 repository 的 Pages 設定選擇',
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
  G20: [{ label: 'GitHub Pages publishing source', url: 'https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site' }],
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

export function buildTutorial(skill, { previousTitle = null, nextTitle = null } = {}) {
  const skillId = skill?.skillId;
  const concept = learningConcepts.get(skillId);
  if (!concept || !examples[skillId]) return null;

  const title = skill.title;
  const topic = skill.topic || skill.learningItems?.join('、') || title;
  const trackName = skill.category || skill.categoryName || skillId[0];
  const pathText = previousTitle
    ? `本節承接「${previousTitle}」，接著練習「${title}」；${nextTitle ? `完成後會銜接「${nextTitle}」。` : '這是目前路線的最後一個節點。'}`
    : `這是 ${trackName} 路線的起點，先建立「${topic}」所需的基本詞彙與概念；${nextTitle ? `接著會學「${nextTitle}」。` : ''}`;
  const practiceText = ['unit-challenge', 'final-challenge'].includes(skill.nodeType)
    ? `整合練習時，先拆解「${topic}」的需求，再依前置節點的概念逐步完成；每完成一步就檢查輸出是否符合需求。`
    : `實作時，先辨認「${topic}」中的語法或資料，再套用本節核心規則，最後檢查結果與預期是否一致。`;

  return {
    skillId,
    status: 'published',
    version: 'v2.2-2026-12',
    label: `${trackName} / ${skillId}`,
    title,
    description: skill.description,
    learningObjective: topic,
    lessons: [
      `核心概念：${concept}`,
      `學習路徑：${pathText}`,
      `實作步驟：${practiceText}`,
      `自我檢核：能否用自己的話解釋「${topic}」中的關鍵術語，並預測下方範例會產生的結構、畫面、值或版本變更？`,
    ],
    learningPoints: [
      `範圍：${topic}`,
      concept,
      `路徑銜接：${previousTitle || '本路線起點'}${nextTitle ? ` → ${nextTitle}` : ' → 完成本路線'}`,
    ],
    keyTerms: getKeyTerms(topic, skillId),
    codeExample: examples[skillId],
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
    && Array.isArray(tutorial.sourceRefs)
    && tutorial.sourceRefs.length > 0,
  );
}

export const tutorialSkillCount = Object.keys(examples).length;
