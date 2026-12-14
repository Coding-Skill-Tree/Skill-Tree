import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const migrationPath = path.join(backendDirectory, 'migrations/013_skill_map_curriculum.sql');
const questionDocuments = [
  path.join(projectDirectory, 'docs/question-bank/html-unit-01-draft.json'),
  path.join(projectDirectory, 'docs/question-bank/html-unit-02-draft.json'),
];
const outputJsonPath = path.join(projectDirectory, 'docs/question-bank/bank-v2.2.json');
const outputMigrationPath = path.join(backendDirectory, 'migrations/017_question_bank_v2_2.sql');

// Rules are short, original learning statements aligned to the supplied V2.2 node plan.
const rules = new Map([
  ['H01', 'HTML 描述文件結構，CSS 控制呈現樣式，JavaScript 加入互動行為。'],
  ['H02', 'HTML 文件以 html 為根元素；head 放中繼資料，body 放主要文件內容。'],
  ['H03', '標籤和內容組成元素；屬性用來設定元素，子元素需依規則正確巢狀。'],
  ['H04', '用標題標籤表達層級、p 表示段落、br 換行、strong 表示重要性、em 表示語氣強調。'],
  ['H05', '有效的文件須維持正確的巢狀關係，並為需要的元素配對開始與結束標籤。'],
  ['H06', '項目順序不重要時用 ul，有先後順序時用 ol；子清單要放在所屬的 li 裡。'],
  ['H07', '用含 href 的 a 元素建立超連結；片段識別碼可連到同一文件中的元素 ID。'],
  ['H08', '相對路徑從目前文件 URL 位置解析；以 / 開頭的路徑從網站根目錄解析。'],
  ['H09', 'img 要有正確的 src 和合適的 alt；音訊或影片應提供使用者可操作的控制項。'],
  ['H10', '文章可用語意化結構、標題、段落和含合適替代文字的圖片組成。'],
  ['H11', '沒有更合適的語意元素時，div 可作一般區塊容器，span 可作一般行內容器。'],
  ['H12', '依頁面區域用途選用 header、nav、main、article、section 和 footer。'],
  ['H13', '表格資料用 table 表示，列用 tr，標題儲存格用 th，資料儲存格用 td。'],
  ['H14', '使用合理的標題層級、有意義的圖片替代文字，以及能表達關係的表格標題和 scope。'],
  ['H15', '語意化結構能讓使用者和輔助科技辨認各區域的用途與層級。'],
  ['H16', 'form 將控制項組成可提交的表單；action 設定目的地、method 設定 HTTP 方法、name 標記提交欄位。'],
  ['H17', '依資料型態選擇 input type，讓瀏覽器提供合適的控制項和內建行為。'],
  ['H18', '將 label 關聯到控制項；單選用 radio、多個獨立選擇用 checkbox，文字或選單輸入則選用合適控制項。'],
  ['H19', '以 required、minlength、maxlength 和 pattern 設定合適的瀏覽器端限制，伺服器仍須再次驗證。'],
  ['H20', '完整的聯絡頁面應結合語意化內容、具標籤的表單控制項和清楚的驗證回饋。'],
  ['C01', 'CSS 宣告由屬性和值組成；規則將宣告套用到選取的元素，HTML 可連結外部樣式表。'],
  ['C02', '元素選擇器比對標籤名稱，.class 比對 class，#id 比對 ID，* 則比對所有元素。'],
  ['C03', '空格選後代、> 選直接子元素、+ 選緊鄰的兄弟元素；偽類表示狀態，偽元素表示元素的一部分。'],
  ['C04', 'Cascade 會依來源、重要性、Specificity 和來源順序決定宣告；只有可繼承屬性會向下繼承。'],
  ['C05', '遇到衝突宣告時，先確認選擇器匹配，再依 Cascade 優先順序判斷最後的計算值。'],
  ['C06', 'color 設定文字色，background-color 或 background 設定背景；opacity 會影響元素及其子孫。'],
  ['C07', 'font-size、font-family、font-weight、line-height 和 text-align 分別控制不同的文字呈現需求。'],
  ['C08', 'px 是固定 CSS 長度；rem 依根元素字級、em 依目前字級情境，vw 和 vh 依視窗尺寸。'],
  ['C09', 'border 設定邊線、border-radius 設定圓角、box-shadow 加上陰影；這些樣式不會改變 HTML 語意。'],
  ['C10', '資訊卡片的 HTML 內容與 CSS 版面、間距、色彩、邊框和字體規則應分開管理。'],
  ['C11', 'content-box 的 width 不含 padding 和 border；border-box 會納入兩者，margin 始終位於 border 外。'],
  ['C12', 'block 會另起一行，inline 隨文字排列，inline-block 可在行內設定盒子尺寸，display:none 不參與版面配置。'],
  ['C13', 'max-width 限制元素可增長的最大寬度，overflow 控制超出元素盒子的內容如何呈現。'],
  ['C14', 'relative 可建立定位參考，absolute 依定位包含區塊，fixed 依視窗，sticky 則受捲動容器條件限制。'],
  ['C15', '角標可在已定位的卡片內使用 absolute；導覽列依需求使用 fixed 或 sticky。'],
  ['C16', 'display:flex 建立 Flex 格式；flex-direction 決定主軸方向，交叉軸與主軸垂直。'],
  ['C17', 'flex-direction 設定主軸方向，flex-wrap 決定項目是否能換到下一行。'],
  ['C18', 'justify-content 對齊主軸，align-items 對齊交叉軸，align-self 單獨調整項目，gap 設定間距。'],
  ['C19', 'flex-basis 設定主軸初始尺寸，flex-grow 分配剩餘空間，flex-shrink 控制空間不足時的收縮。'],
  ['C20', 'Flex 適合一維卡片列或導覽列，再依主軸和交叉軸設定項目的排列與對齊。'],
  ['C21', 'display:grid 建立格線；grid-template-columns 和 grid-template-rows 定義軌道，fr 分配可用空間。'],
  ['C22', 'grid-column 和 grid-row 指定項目跨越的格線，grid-area 可指定命名或編號區域。'],
  ['C23', 'repeat() 簡化重複軌道；minmax() 設定軌道範圍，auto-fit 和 auto-fill 可建立響應式重複軌道。'],
  ['C24', '儀表板可用二維 CSS Grid 定義列與欄，再將各面板放進指定格線區域。'],
  ['C25', '依內容需要設定 media query 斷點；Mobile First 先定義小螢幕版面，再增加較寬螢幕規則。'],
  ['C26', '以彈性尺寸和 max-width 避免溢出，用 clamp() 限制響應值範圍，並以 object-fit 控制圖片裁切。'],
  ['C27', '提供清楚的鍵盤焦點樣式，適度使用 transition，並尊重使用者減少動態效果的偏好。'],
  ['C28', '響應式網站結合彈性版面、合適的媒體查詢，以及不超出容器的媒體內容。'],
  ['J01', '瀏覽器會執行由 script 載入的 JavaScript；console.log 可將值輸出到開發者主控台檢查。'],
  ['J02', 'let 和 const 是區塊作用域；const 禁止重新指定變數，var 則是函式作用域並有較舊的提升行為。'],
  ['J03', 'String、Number 和 Boolean 是基本型別；null 表示刻意留空，undefined 常表示尚未指定值。'],
  ['J04', '算術運算子計算數值，指定運算子儲存值；用 Number 或 String 明確轉型可讓型別變化清楚。'],
  ['J05', 'Template Literal 使用反引號和插值表達式；length 取得字串長度，includes 檢查是否包含子字串。'],
  ['J06', '依程式執行順序追蹤每個變數目前的值和型別，再判斷最後輸出。'],
  ['J07', '=== 不做型別轉換比較；&& 要求兩側皆為 truthy，|| 取可用的 truthy 值，! 反轉 truthiness。'],
  ['J08', 'if 和 else if 依序檢查條件；前面的條件都不符合時才執行 else。'],
  ['J09', 'switch 依單一表達式比對 case；三元運算子可簡潔表示兩種結果的選擇。'],
  ['J10', 'for 迴圈每輪先檢查條件，執行本輪內容後才執行更新運算式。'],
  ['J11', 'while 在條件為真時重複；break 結束迴圈，continue 跳到下一輪。'],
  ['J12', '重複計算時先初始化累計值，在迴圈中更新，並仔細檢查停止條件。'],
  ['J13', '函式宣告定義可重複使用的行為；呼叫函式時才會執行其內容。'],
  ['J14', 'Parameter 是函式定義中的參數名稱，Argument 是呼叫時傳入的值，return 將結果交回呼叫端。'],
  ['J15', '全域綁定依宣告方式在全域可用，函式綁定留在函式內，let 和 const 則遵循區塊作用域。'],
  ['J16', '箭頭函式使用 =>；單一表達式主體會隱含回傳，使用大括號主體時則須明確寫 return。'],
  ['J17', 'SyntaxError 表示語法無效，ReferenceError 表示找不到綁定，TypeError 表示值不支援該操作；可用 DevTools 檢查。'],
  ['J18', '將重複邏輯封裝為有明確輸入和回傳值的函式，再於需要處呼叫。'],
  ['J19', '陣列索引從 0 開始；push 和 pop 會修改尾端，slice 不修改原陣列，splice 會直接編輯原陣列。'],
  ['J20', 'for...of 逐一取得可迭代值；forEach 對陣列項目呼叫 callback，但不能用 break 提前離開。'],
  ['J21', '物件以 key-value 儲存屬性；固定識別字可用點記法，動態 key 則用中括號記法。'],
  ['J22', 'map 轉換每個項目並回傳新陣列，filter 保留符合項目，find 找第一個匹配或回傳 undefined，some 回傳布林值。'],
  ['J23', '解構讀取指定值，spread 展開或淺層複製資料，rest 收集其餘值。'],
  ['J24', '處理商品或成績清單時，map 用來轉換、filter 用來篩選、find 用來尋找單筆資料。'],
  ['J25', 'querySelector 回傳第一個匹配的 DOM 元素或 null；querySelectorAll 回傳靜態 NodeList。'],
  ['J26', 'textContent 設定純文字，value 讀寫表單欄位值，classList 可新增、移除或切換 CSS 類別。'],
  ['J27', 'createElement 建立尚未掛入頁面的節點，append 將節點加入父元素，remove 移除現有節點。'],
  ['J28', 'addEventListener 註冊 click、input 或 change 等事件處理函式，不會取代其他監聽器。'],
  ['J29', '用 submit 事件處理表單；要改由程式接手時呼叫 preventDefault，再驗證 event.target 的欄位值。'],
  ['J30', '依事件更新相應資料和 DOM 狀態，並明確處理動態元件的新增與刪除。'],
  ['J31', 'ES module 透過 export 提供可重用值，並依模組路徑 import；default 和 named export 的匯入語法不同。'],
  ['J32', 'JSON.stringify 將 JavaScript 資料轉成 JSON 字串，JSON.parse 將 JSON 字串還原成資料，localStorage 儲存字串。'],
  ['J33', 'Promise 表示稍後才會完成的結果；async 函式回傳 Promise，await 會在該非同步函式中等待結果。'],
  ['J34', 'fetch 傳送 HTTP 請求並回傳 Response；解析 response.json() 前先檢查 response.ok。'],
  ['J35', 'try 和 catch 處理拋出的錯誤或 rejected Promise，finally 用於清理；介面應呈現載入和錯誤狀態。'],
  ['J36', 'API 搜尋功能需等待請求、檢查 HTTP 狀態、解析資料、處理錯誤，再篩選或顯示結果。'],
  ['R01', 'React 以元件組成使用者介面；npm 管理套件和指令，Vite 提供開發與建置等專案工具。'],
  ['R02', 'JSX 用大括號嵌入 JavaScript 表達式，以 className 設定 CSS 類別，Fragment 可群組多個同層元素。'],
  ['R03', '函式元件使用大寫開頭名稱，回傳可呈現的介面，也能組合到其他元件中。'],
  ['R04', '父元件以唯讀 props 傳值給子元件；children 代表元件標籤之間的巢狀內容。'],
  ['R05', '可重用商品卡片透過 props 接收各商品資料，並以相同結構呈現不同商品。'],
  ['R06', '用 JavaScript 條件或三元運算子，依目前狀態選擇要呈現的介面。'],
  ['R07', '用 map 呈現陣列項目，並替每個同層項目提供可穩定識別它的 key。'],
  ['R08', '使用 onClick 等 camelCase 事件屬性，傳入處理函式讓 React 在事件發生時呼叫。'],
  ['R09', 'useState 回傳目前 render 的狀態和 setter；呼叫 setter 會安排以新狀態重新 render。'],
  ['R10', '計數器或收藏控制項將變動值放入 state，並在事件發生時透過 setter 更新。'],
  ['R11', 'state 是目前 render 的快照；新值依賴先前值時使用函式型 updater。'],
  ['R12', '更新 state 時建立新的陣列或物件；以 map 取代項目、filter 刪除項目，不直接修改原狀態。'],
  ['R13', '受控輸入欄位由 state 提供 value，並在 onChange 更新 state；onSubmit 處理表單送出。'],
  ['R14', '將共用狀態提升到最近的共同父元件，再以值和 callback props 傳給需要的子元件。'],
  ['R15', '待辦清單以 state 保存原始項目和搜尋字詞，再依搜尋與篩選條件推導可見清單。'],
  ['R16', 'useEffect 用於 render 後與外部系統同步；單純由現有資料推導的畫面值不必多放一個 Effect。'],
  ['R17', 'Effect 依賴列出所有使用的 reactive 值，並以 cleanup 釋放或取消上一輪外部工作。'],
  ['R18', '在適當的 Effect 或事件中載入 API，等待 fetch、檢查回應，再以解析後資料更新 state。'],
  ['R19', '明確呈現 loading、error、empty 和 success 狀態，並忽略或取消過期請求的回應。'],
  ['R20', '搜尋介面追蹤查詢字詞和請求狀態，取得匹配資料並呈現載入、錯誤、空結果或清單。'],
  ['R21', 'BrowserRouter 提供瀏覽器歷史脈絡，Routes 選出匹配路由，Route 將路徑對應到元素。'],
  ['R22', 'Link 宣告式導覽，useNavigate 在程式中導覽，useParams 讀取動態路徑參數。'],
  ['R23', '建立 context，在消費者上層放 Provider，再用 useContext 讀取最近的提供值。'],
  ['R24', '用不同路由呈現商品清單和詳情頁，再以動態商品 ID 連結詳情與對應項目。'],
  ['R25', 'useRef 跨 render 保存可變參照但不因變更觸發 render；DOM ref 可透過 current 聚焦輸入欄位。'],
  ['R26', '自訂 Hook 以 use 開頭，可組合內建 Hooks，且遵循元件和 Hook 頂層呼叫規則。'],
  ['R27', '依職責拆分介面元件，以 React DevTools 檢查元件樹和狀態，並執行正式建置檢查整合錯誤。'],
  ['R28', '商品搜尋與收藏系統分開管理可重用元件、查詢與收藏狀態，以及路由或資料處理責任。'],
  ['G01', 'Git 在本機記錄儲存庫版本；GitHub 託管 Git 儲存庫，並提供協作服務。'],
  ['G02', 'git init 在目前資料夾建立儲存庫；git config 設定 user.name、user.email 等身分資訊。'],
  ['G03', 'git status 顯示工作目錄和暫存區狀態；git add 將指定變更放入下一次提交的暫存區。'],
  ['G04', 'git commit 記錄暫存區快照；git log 顯示提交歷史、訊息和識別碼。'],
  ['G05', '首次本機提交依序初始化儲存庫、暫存預期檔案，再提交暫存變更。'],
  ['G06', 'git diff 顯示尚未暫存的變更，git diff --staged 顯示已暫存差異，git show 檢視提交或物件。'],
  ['G07', 'git restore <file> 從暫存區還原工作目錄；git restore --staged <file> 將檔案移出暫存區。'],
  ['G08', 'git revert 產生反向提交；git reset 移動目前分支或索引，可能改寫本機歷史。'],
  ['G09', '.gitignore 預設忽略符合規則的未追蹤檔案，但不會停止追蹤已提交檔案。'],
  ['G10', '依錯誤類型選擇修正方式：取消暫存可用 restore --staged，還原工作目錄需謹慎，共享歷史可用 revert。'],
  ['G11', '分支是指向提交序列的可移動名稱；HEAD 指出目前檢出的提交或分支。'],
  ['G12', 'git switch -c <name> 建立並切換到新分支；git switch <name> 切換到既有分支。'],
  ['G13', 'git merge 將另一分支整合進目前分支；歷史允許時 fast-forward 會直接移動分支指標。'],
  ['G14', '解決合併衝突時，編輯檔案保留正確結果、移除衝突標記，再將修正加入暫存區。'],
  ['G15', '功能分支隔離開發；在該分支提交變更並完成驗證後，再合併到目標分支。'],
  ['G16', 'remote 以本機名稱保存遠端儲存庫 URL；clone 建立本機副本，origin 是慣用預設名稱。'],
  ['G17', 'git push 將本機提交送到遠端；git push -u 可在首次推送新分支時設定 upstream。'],
  ['G18', 'git fetch 下載遠端更新但不整合到目前分支；git pull 會先 fetch，再整合更新。'],
  ['G19', 'Pull Request 提出分支變更供討論與審查，再決定是否整合；Code Review 檢查提案差異。'],
  ['G20', '團隊發布流程先合併已審查的分支，再設定 GitHub Pages 發布正確的網站來源。'],
]);

function readCurriculumSkills(sql) {
  const pattern = /\(\s*'([HCJRG]\d{2})',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']*)',\s*'([\s\S]*?)'::jsonb,\s*(-?\d+),\s*(-?\d+),\s*(\d+),\s*(\d+),\s*'([^']+)',\s*'([^']*)',\s*true\s*\)/gu;
  const rows = [];
  for (const match of sql.matchAll(pattern)) {
    rows.push({
      skillId: match[1],
      categoryId: match[2],
      unitId: match[3],
      title: match[4],
      nodeType: match[11],
      topic: match[12],
    });
  }
  return rows;
}

function validateQuestion(question, node) {
  if (!node || question.skillId !== node.skillId) throw new Error('Question references a missing skill node.');
  if (typeof question.prompt !== 'string' || question.prompt.trim().length === 0 || question.prompt.length > 500) {
    throw new Error('Question prompt is empty or exceeds the admin API limit: ' + question.id);
  }
  if (question.answerMode !== 'single' || !Array.isArray(question.choices) || question.choices.length !== 3) {
    throw new Error('Question must be a three-option single choice: ' + question.id);
  }
  if (question.choices.some((choice) => typeof choice !== 'string' || choice.trim().length === 0 || choice.length > 180)) {
    throw new Error('Question choice is empty or exceeds the admin API limit: ' + question.id);
  }
  if (!Array.isArray(question.correctChoices) || question.correctChoices.length !== 1 || ![0, 1, 2].includes(question.correctChoices[0])) {
    throw new Error('Question must have one valid correct answer: ' + question.id);
  }
  if (!Array.isArray(question.choiceExplanations) || question.choiceExplanations.length !== 3
    || question.choiceExplanations.some((value) => typeof value !== 'string' || !value.trim() || value.length > 1200)) {
    throw new Error('Question must have an explanation for each option: ' + question.id);
  }
  if (typeof question.explanation !== 'string' || !question.explanation.trim() || question.explanation.length > 1200) {
    throw new Error('Question answer explanation is empty or exceeds the admin API limit: ' + question.id);
  }
}

function makeGeneratedQuestion(node, previous, next, index) {
  const neighbors = [previous, next];
  const promptPatterns = [
    '準備處理「' + node.title + '」（' + node.topic + '），哪個做法最符合本節點目標？',
    '在小型專案中實作「' + node.title + '」時，哪個判斷應優先採用？',
    '進行程式碼檢視，要確認「' + node.title + '」是否正確，下列哪項最符合要求？',
    '除錯時發現「' + node.topic + '」沒有達到預期，哪個方向最適合先檢查？',
    '把「' + node.title + '」整合進完整作品時，哪個原則能直接完成這個節點的要求？',
  ];
  const correctRule = rules.get(node.skillId);
  const statements = [
    { skillId: node.skillId, title: node.title, rule: correctRule },
    ...neighbors.map((item) => ({ skillId: item.skillId, title: item.title, rule: rules.get(item.skillId) })),
  ];
  const order = index % 3 === 0 ? [0, 1, 2] : index % 3 === 1 ? [1, 2, 0] : [2, 0, 1];
  const choices = order.map((statement) => statements[statement].rule);
  const correctIndex = order.indexOf(0);
  const choiceExplanations = order.map((statement) => {
    const item = statements[statement];
    if (statement === 0) {
      return '正確。' + item.rule + '這項原則直接對應「' + node.title + '」的任務目標。';
    }
    return '這項原則適用於「' + item.title + '」：' + item.rule
      + '；但本題要求的是「' + node.title + '」，需依本節點的目標判斷。';
  });
  const applications = [
    '辨認題目指定的節點，再確認它的標準用途。',
    '把任務條件與節點學習目標逐一比對。',
    '先判斷目前問題屬於哪一個節點，再選對應做法。',
    '避免把相鄰概念混用，依這個節點的核心規則修正。',
    '用本節點原則完成實作，並檢查結果是否符合需求。',
  ];
  return {
    id: node.skillId + '-Q' + String(index + 1).padStart(3, '0'),
    version: 1,
    skillId: node.skillId,
    learningObjective: '能依節點目標運用「' + node.title + '」中的' + node.topic + '。',
    prompt: promptPatterns[index],
    choices,
    answerMode: 'single',
    correctChoices: [correctIndex],
    choiceExplanations,
    explanation: '本題聚焦「' + node.title + '」（' + node.topic + '）。' + correctRule
      + applications[index],
    difficulty: index < 2 ? 'beginner' : index < 4 ? 'intermediate' : 'advanced',
    status: 'published',
    sourceRefs: [node.skillId[0] === 'H'
      ? 'HTML-STD'
      : node.skillId[0] === 'C'
        ? 'CSS-W3C'
        : node.skillId[0] === 'J'
          ? 'ECMASCRIPT'
          : node.skillId[0] === 'R'
            ? 'REACT-DOCS'
            : 'GIT-DOCS'],
    authorship: 'original',
  };
}

function sqlLiteral(value) {
  return "'" + String(value).replaceAll("'", "''") + "'";
}

const curriculumSql = await readFile(migrationPath, 'utf8');
const nodes = readCurriculumSkills(curriculumSql);
if (nodes.length !== 132 || rules.size !== nodes.length || nodes.some((node) => !rules.has(node.skillId))) {
  throw new Error('Question rules must cover the 132 active nodes from migration 013.');
}

const draftQuestions = [];
for (const filePath of questionDocuments) {
  const document = JSON.parse(await readFile(filePath, 'utf8'));
  for (const question of document.questions ?? []) {
    draftQuestions.push({ ...question, status: 'published' });
  }
}
const bySkill = new Map(nodes.map((node) => [node.skillId, []]));
for (const question of draftQuestions) {
  const list = bySkill.get(question.skillId);
  if (!list) throw new Error('Existing draft question references an unknown skill: ' + question.id);
  list.push(question);
}

const nodesByCategory = new Map();
for (const node of nodes) {
  const group = nodesByCategory.get(node.categoryId) ?? [];
  group.push(node);
  nodesByCategory.set(node.categoryId, group);
}
for (const node of nodes) {
  const current = bySkill.get(node.skillId);
  if (current.length >= 5) continue;
  const categoryNodes = nodesByCategory.get(node.categoryId);
  const nodeIndex = categoryNodes.findIndex((item) => item.skillId === node.skillId);
  const previous = categoryNodes[(nodeIndex - 1 + categoryNodes.length) % categoryNodes.length];
  const next = categoryNodes[(nodeIndex + 1) % categoryNodes.length];
  for (let questionIndex = current.length; questionIndex < 5; questionIndex += 1) {
    current.push(makeGeneratedQuestion(node, previous, next, questionIndex));
  }
}

const questionBank = nodes.flatMap((node) => bySkill.get(node.skillId));
const questionsById = new Set();
const promptsBySkill = new Set();
for (const question of questionBank) {
  const node = nodes.find((item) => item.skillId === question.skillId);
  validateQuestion(question, node);
  const promptKey = question.skillId + '\u0000' + question.prompt;
  if (questionsById.has(question.id) || promptsBySkill.has(promptKey)) {
    throw new Error('Question IDs and prompts must be unique: ' + question.id);
  }
  questionsById.add(question.id);
  promptsBySkill.add(promptKey);
}
if (bySkill.size !== 132 || [...bySkill.values()].some((list) => list.length < 5)) {
  throw new Error('Every active skill must have at least five quiz-eligible questions.');
}

const output = {
  bankVersion: 2,
  curriculum: 'Skill Tree V2.2',
  catalogVersion: 2,
  createdAt: '2026-12-11',
  sourceUsePolicy: '原創題目；以官方標準／文件核對概念，V2.2 PDF 用於節點範圍與題型方向，不複製來源題目。',
  questionFormat: {
    supportedMode: 'single-choice',
    note: '目前測驗 API 支援三選一；後半路線以情境、程式閱讀和除錯選項呈現練習，不接受自由輸入程式碼。',
  },
  readiness: {
    status: 'authored',
    readyForImport: true,
    validation: ['132 個正式節點逐一覆蓋', '每題 3 個選項、單一正解、完整答案與選項解析', '匯入狀態為 published 且非 demo'],
    humanSubjectMatterReview: '尚未記錄獨立審題；可由後台管理員修訂或下架。',
  },
  counts: {
    activeSkillCount: nodes.length,
    questionCount: questionBank.length,
    minimumPerSkill: 5,
    minimumQuestionCount: nodes.length * 5,
  },
  sources: [
    { sourceId: 'HTML-STD', title: 'WHATWG HTML Living Standard', url: 'https://html.spec.whatwg.org/multipage/' },
    { sourceId: 'CSS-W3C', title: 'W3C CSS Specifications', url: 'https://www.w3.org/Style/CSS/specs.html' },
    { sourceId: 'ECMASCRIPT', title: 'ECMAScript Language Specification', url: 'https://tc39.es/ecma262/' },
    { sourceId: 'REACT-DOCS', title: 'React Learn and Reference', url: 'https://react.dev/learn' },
    { sourceId: 'GIT-DOCS', title: 'Git Reference Manual', url: 'https://git-scm.com/docs' },
  ],
  questions: questionBank,
};

await writeFile(outputJsonPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
const jsonLiteral = sqlLiteral(JSON.stringify(questionBank));
const migration = [
  '-- Skill Tree V2.2 question bank: original, published, three-choice single-select content.',
  '-- Generated from docs/question-bank/bank-v2.2.json; existing prompt conflicts are preserved.',
  'WITH bank AS (',
  '  SELECT *',
  '  FROM jsonb_to_recordset(' + jsonLiteral + '::jsonb) AS question(',
  '    "skillId" text, prompt text, choices jsonb, "correctChoices" jsonb,',
  '    "choiceExplanations" jsonb, explanation text, difficulty text, status text',
  '  )',
  ')',
  'INSERT INTO questions (',
  '  skill_id, prompt, choices, correct_choice, answer_mode, correct_choices,',
  '  choice_explanations, explanation, difficulty, status, active, is_demo',
  ')',
  'SELECT "skillId", prompt, choices, ("correctChoices" ->> 0)::smallint,',
  "       'single', \"correctChoices\", \"choiceExplanations\", explanation, difficulty, 'published', true, false",
  'FROM bank',
  'ON CONFLICT (skill_id, prompt) DO NOTHING;',
  '',
].join('\n');
await writeFile(outputMigrationPath, migration, 'utf8');
console.log('Wrote ' + questionBank.length + ' published questions across ' + nodes.length + ' nodes.');
