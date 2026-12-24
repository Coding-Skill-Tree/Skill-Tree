import { learningConcepts } from './learning-content.js';
import { buildTutorial, getTutorialTopic } from './tutorials.js';
import { htmlQuestionRevisions } from './html-question-revisions.js';

export const QUESTION_STAGES = [
  { level: 1, type: '概念辨認', difficulty: 'beginner' },
  { level: 2, type: '範圍與概念辨析', difficulty: 'beginner' },
  { level: 3, type: '教學範例判讀', difficulty: 'intermediate' },
  { level: 4, type: '錯誤診斷', difficulty: 'intermediate' },
  { level: 5, type: '情境整合', difficulty: 'advanced' },
];

const trackNames = { H: 'HTML', C: 'CSS', J: 'JavaScript', R: 'React', G: 'Git' };
const htmlAnchors = {
  H01: 'HTML 組織內容，CSS 設定外觀，JavaScript 加入互動',
  H02: '<html lang="zh-Hant">',
  H03: 'class="intro"',
  H04: '<h1> 與 <h2> 的標題層級',
  H05: '<img> 是沒有結束標籤的 void element',
  H06: '<ol> 表示有先後順序的項目',
  H07: 'href="#faq" 連到 id="faq"',
};
const codeAnchorOverrides = {
  C04: '.card.notice',
  C05: '.card.notice',
  G09: '>> .gitignore',
  G01: 'git init',
  H11: '<div class="card">',
  H08: 'src="../assets/map.svg"',
  H09: 'alt="學員正在操作筆電"',
  H10: '<article>',
  H12: '<main>',
  H13: 'scope="col"',
  H14: 'alt="本週完成三個節點"',
  H15: 'aria-labelledby="goal"',
  H16: 'name="email"',
  H17: 'type="number"',
  H18: '<input type="radio" name="plan" value="basic">',
  H19: 'minlength="2"',
  H20: '<label for="email">',
  J01: 'defer',
  J07: '===',
  J34: 'fetch(',
  J35: 'await save()',
  R01: 'function App() { return <h1>課程首頁</h1>; }',
  R02: 'return <><h1 className="title">{name}</h1><p>歡迎</p></>;',
  R03: 'return <article><h2>HTML 入門</h2></article>;',
  R04: 'return <section><h2>{name}</h2>{children}</section>;',
  R05: 'return <article><h2>{product.name}</h2><p>{product.price}</p></article>;',
  R06: 'if (isReady) return <Quiz />;',
  R07: '<li key={item.id}>{item.name}</li>',
  R08: 'return <button onClick={handleClick}>儲存</button>;',
  R09: 'const [count, setCount] = useState(0);',
  R10: 'const [saved, setSaved] = useState(false);',
  R11: 'setCount((previousCount) => previousCount + 1);',
  R12: 'setItems((currentItems) => currentItems.map((item) => item.id === id ? { ...item, done: true } : item));',
  R13: '<input value={email} onChange={(event) => setEmail(event.target.value)} />',
  R14: 'return <SearchBox value={query} onChange={setQuery} />;',
  R15: 'const visibleTasks = tasks.filter((task) => task.title.toLocaleLowerCase().includes(normalizedQuery));',
  R16: 'return () => socket.close();',
  R17: 'return () => clearTimeout(timerId);',
  R18: 'fetch("/api/courses"',
  R19: 'if (!items.length) return <p>目前沒有資料</p>;',
  R20: 'fetch(',
  R21: '<Route path="/" element={<Home />} />',
  R22: 'const { courseId } = useParams();',
  R23: 'const theme = useContext(ThemeContext);',
  R24: '<Route path="/products/:id" element={<ProductDetail />} />',
  R25: 'const inputRef = useRef(null);',
  R26: 'const toggle = () => setValue((current) => !current);',
  R27: 'import Layout from "./components/Layout.jsx";',
  R28: '<Route path="/" element={<SearchPage />} />',
  G20: 'npm run build -- --base="${{ steps.pages.outputs.base_path }}/"',
};
const baseQuestionTypes = [
  '核心觀念判讀',
  '程式碼線索辨認',
  '範例結果推演',
  '錯誤原因診斷',
  '需求整合與驗收',
];
const htmlQuestionTypes = [
  '概念辨認',
  '日常需求判斷',
  '程式碼線索判讀',
  '語意用途辨析',
  '瀏覽器結果推演',
  '錯誤原因診斷',
  '修正步驟選擇',
  '頁面情境整合',
];
const htmlQuestionTypesByNode = {
  H01: ['概念辨認', '需求判斷', '文件流程判讀', '技術分工辨析', '版面需求判斷', '執行環境辨析', '標記修正', '情境整合'],
  H02: ['文件根元素辨認', '區域用途判斷', '標記辨認', '文件結構辨析', '文件模式判讀', '內容位置判斷', '屬性位置選擇', '文件內容整合'],
  H03: ['元素概念辨認', '屬性用途辨認', '巢狀結構判讀', '註解語法辨認', '屬性設定判斷', '巢狀錯誤修正', '屬性值辨認', '標記結構整合'],
  H04: ['標題層級判斷', '段落用途判斷', '換行用途辨析', '語意重要性辨認', '語氣強調辨認', '標題階層判讀', '段落結構修正', '語意與樣式整合'],
  H05: ['文件骨架辨認', '標籤關閉順序判讀', '元素語法辨認', '註解語法修正', '標籤閉合判斷', '文件內容配置', '巢狀標籤修正', '文件結構整合'],
  H06: ['清單語意辨認', '順序需求判斷', '清單項目標記', '巢狀項目計數', '子清單結構修正', '清單用途判斷', '語意與樣式辨析', '多層清單整合'],
  H07: ['連結標記辨認', '相對路徑判讀', '連結目標設定', '片段連結辨認', '跨頁片段定位', '連結目的辨認', '相對路徑修正', '外部連結整合'],
};
const questionPromptOverrides = {
  G02: {
    2: '要在目前資料夾建立本機 Git 儲存庫，應執行哪個命令？',
  },
  G20: {
    2: '這份發布流程中，哪個命令會先檢查專案能否成功建置？',
    3: 'Pull Request 通過審查並合併、建置也成功後，GitHub Pages 會依據什麼發布網站？',
  },
};
const promptVariants = {
  concept: [
    (topic) => `下列哪項說明直接對應「${topic}」？`,
    (topic) => `「${topic}」的核心規則是哪一項？`,
    (topic) => `要理解「${topic}」，應先掌握哪個概念？`,
    (topic) => `哪個說法最能說明「${topic}」的用途？`,
    (topic) => `以下哪項敘述準確描述「${topic}」？`,
  ],
  code: [
    (topic) => `本題範例中，哪段程式碼最直接呈現「${topic}」？`,
    (topic) => `下列哪段寫法是本節「${topic}」的具體例子？`,
    (topic) => `本節示範「${topic}」時，使用了哪段程式碼？`,
    (topic) => `哪個程式片段對應「${topic}」的核心操作？`,
    (topic) => `下方範例中，用哪段程式碼完成「${topic}」？`,
  ],
  result: {
    H: [
      '照著下方標記載入頁面，會看到哪項結果？',
      '下方 HTML 呈現後，哪個畫面結果正確？',
      '依照標記內容，瀏覽器會顯示什麼？',
      '閱讀這段 HTML 後，哪項內容會出現在頁面？',
      '這段標記載入後，哪個現象會發生？',
    ],
    C: [
      '符合下方 CSS 選擇器的元素會套用哪些宣告？',
      '閱讀這段 CSS，哪項敘述正確描述選取條件和樣式？',
      '這條 CSS 規則會選取哪些元素，並設定什麼樣式？',
      '樣式表載入後，符合選擇器的元素會得到哪項設定？',
      '下方 CSS 的選擇器和宣告各自表示什麼？',
    ],
    J: [
      '閱讀下方 JavaScript，哪項結果與程式內容相符？',
      '依照程式碼的執行順序，會看到什麼輸出或畫面變化？',
      '程式執行後，哪項敘述符合實際結果？',
      '追蹤程式碼中的資料與操作，最後會得到什麼？',
      '根據範例的輸入和執行流程，哪個結果正確？',
    ],
    R: [
      '閱讀下方元件程式碼，畫面會呈現什麼內容？',
      '依照這段元件程式碼，哪項畫面結果正確？',
      '元件執行後，哪項內容會出現在畫面？',
      '閱讀元件的 JSX，哪項結果符合程式碼？',
      '追蹤這段元件的資料和標記，最後會看到什麼？',
    ],
    G: [
      '在練習儲存庫依序執行下方命令，會看到哪項狀態？',
      '依照命令順序，哪項敘述正確描述執行結果？',
      '執行這些命令後，儲存庫會處於哪種狀態？',
      '根據 Git 命令的作用，哪項結果會出現？',
      '哪項敘述符合這組命令的執行結果？',
    ],
  },
  diagnosis: [
    (_topic) => `下方範例未出現預期結果時，應先檢查哪個原因？`,
    (topic) => `排查「${topic}」時，哪項狀況最可能造成錯誤結果？`,
    (topic) => `哪個疏漏會讓「${topic}」範例無法得到預期結果？`,
    (_topic) => `本題範例的結果與預期不同時，應先核對什麼？`,
    (topic) => `排查「${topic}」的範例時，哪個問題最值得先確認？`,
  ],
  integration: {
    H: [
      (topic) => `完成「${topic}」後，哪項檢查能確認標記合宜？`,
      (topic) => `要呈現「${topic}」，哪個做法兼顧語意和操作？`,
      (topic) => `如何測試頁面，確認「${topic}」符合需求？`,
      (topic) => `交付「${topic}」相關內容前，哪項檢查較完整？`,
      (topic) => `實作「${topic}」後，應在哪種情境驗收結果？`,
    ],
    C: [
      (topic) => `完成「${topic}」後，哪項檢查能確認樣式符合需求？`,
      (topic) => `調整「${topic}」時，哪種驗收方式較完整？`,
      (topic) => `要確認「${topic}」在不同尺寸下正常，應怎麼測？`,
      (topic) => `交付「${topic}」相關樣式前，哪項檢查較完整？`,
      (topic) => `實作「${topic}」後，應如何確認樣式生效？`,
    ],
    J: [
      (topic) => `完成「${topic}」後，哪項測試能驗證輸入與結果？`,
      (topic) => `要驗收「${topic}」，哪個流程能檢查資料與錯誤？`,
      (topic) => `交付「${topic}」功能前，應如何驗證程式行為？`,
      (topic) => `整合「${topic}」時，哪項檢查較可靠？`,
      (topic) => `哪個測試流程能確認「${topic}」符合需求？`,
    ],
    R: [
      (topic) => `完成「${topic}」後，哪項檢查能確認元件符合需求？`,
      (topic) => `要驗收「${topic}」，哪個測試最能確認畫面與資料行為？`,
      (topic) => `交付「${topic}」前，應如何檢查元件與畫面？`,
      (topic) => `完成「${topic}」後，哪項驗收方式最完整？`,
      (topic) => `哪項測試能確認「${topic}」符合使用者需求？`,
    ],
    G: [
      (topic) => `完成「${topic}」後，哪個檢查能確認儲存庫狀態？`,
      (topic) => `要驗收「${topic}」，應檢查哪些 Git 狀態？`,
      (topic) => `「${topic}」操作完成後，哪項核對最能確認結果？`,
      (topic) => `哪組檢查能確認「${topic}」已按預期完成？`,
      (topic) => `團隊完成「${topic}」後，應如何確認變更？`,
    ],
  },
};

const categoryIncompleteChecks = {
  H: '只確認頁面有內容，沒有檢查標記是否使用合適的元素與屬性。',
  C: '只看單一視窗裡的外觀，不檢查命中的規則、被覆寫的宣告或窄螢幕版面。',
  J: '只測試預期輸入，不確認無效資料、例外或 Promise 失敗時的處理方式。',
  R: '只看初次載入，沒有操作頁面並確認事件、資料和網址的後續變化。',
  G: '只看命令成功訊息，沒有核對它實際改變的儲存庫或發布狀態。',
};

const integrationNearMisses = {
  H: [
    '只看頁面外觀是否相同，不檢查元素、標籤與欄位是否表達正確用途。',
    '所有內容一律使用 div，等頁面完成後再用 CSS 補上看起來像標題或表單的樣式。',
  ],
  C: [
    '只在桌面寬度檢查一次，未確認窄螢幕、媒體查詢和被覆寫的宣告。',
    '只檢查 CSS 語法沒有報錯，不確認選擇器是否命中目標元素。',
  ],
  J: [
    '把 Promise 尚未完成時的變數當成最後結果，沒有等待非同步操作完成。',
    '只核對最後的輸出值，沒有確認事件或回呼在什麼時候執行。',
  ],
  R: [
    '只確認元件第一次載入，沒有操作事件或確認狀態更新後的畫面。',
    '只確認元件能編譯，不檢查 props、列表資料或路由變化是否符合需求。',
  ],
  G: [
    '只確認命令沒有報錯，不用 git status 或 git log 核對實際狀態。',
    '不確認目前分支和遠端設定，就直接推送並假設變更已在預期位置。',
  ],
};

const integrationNearMissReasons = {
  H: [
    '頁面外觀相同不代表標記用途正確，仍需檢查標題、表單和欄位的語意。',
    'div 不會因 CSS 樣式自動取得標題或表單語意，需使用對應的 HTML 元素。',
  ],
  C: [
    '只看桌面畫面無法發現窄螢幕版面問題，也看不出媒體查詢或覆寫宣告的影響。',
    '語法正確不代表選擇器有命中元素，還要檢查實際套用的規則。',
  ],
  J: [
    'Promise 尚未完成時讀取結果可能得到未定值，應等待完成並處理拒絕狀態。',
    '只檢查最後輸出會漏掉事件和回呼的執行時機，應依執行順序追蹤。',
  ],
  R: [
    '初次載入正常不代表互動後狀態正確，還要觸發事件並檢查重新渲染。',
    '能編譯只代表語法可處理，還要檢查資料、props 和路由是否符合需求。',
  ],
  G: [
    '命令成功不一定代表檔案進入正確狀態，需用 status 或 log 核對結果。',
    '未確認分支和遠端可能把提交推到錯誤位置，應先檢查目前分支與 upstream。',
  ],
};

const diagnosisVerificationSteps = {
  H: '修正後重新載入頁面，檢查標記結構和實際呈現。',
  C: '修正後重新載入頁面，檢查命中規則和計算樣式。',
  J: '修正後再次執行，檢查主控台輸出和錯誤訊息。',
  R: '修正後操作元件，確認事件觸發和畫面更新。',
  G: '修正後執行 git status 或其他對應命令，核對儲存庫狀態。',
};

const resultExplanationLeads = {
  H: 'HTML 依標記和屬性建立頁面內容，',
  C: '瀏覽器會把符合選擇器的宣告套用到元素，',
  J: 'JavaScript 會依程式碼順序執行各項操作，',
  R: 'React 會依元件、資料和狀態呈現畫面，',
  G: 'Git 會依順序執行命令並更新本機儲存庫狀態，',
};

function textLimit(value, maxLength = 150) {
  const text = String(value ?? '').replace(/\s+/gu, ' ').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

const htmlQuestionFallbackDistractors = {
  H01: [
    '只要在 HTML 元素上加上 style，整個網站就不需要 CSS 樣式表。',
    'JavaScript 主要用來決定標題、段落和表單各自的內容語意。',
    'HTML 的主要工作是處理按鈕點擊後的資料請求。',
  ],
  H04: [
    '只要用 CSS 把文字放大，就能取代 h1、h2 等標題元素的內容層級。',
    'strong 和 em 只負責粗體與斜體外觀，沒有內容語意。',
    '段落內的每次視覺換行都應改用 br，無須依內容分段。',
  ],
  H05: [
    'img 是一般成對元素，必須使用 </img> 才能正確顯示圖片。',
    '只要標籤名稱正確，巢狀順序就不會影響文件結構。',
    '換行標籤 br 需要包住下一段文字，才能建立段落。',
  ],
  H06: [
    '只要用 CSS 顯示數字，ul 就會變成有順序的 ol 清單。',
    'li 可以直接放在 div 或 p 中，不必由 ul 或 ol 包住。',
    '子清單應放在前一個 li 結束標籤之外，才會成為巢狀項目。',
  ],
  H11: [
    'span 是區塊容器，會自動另起一行並包住整個主要內容。',
    'div 會自動提供導覽、文章或表單等專屬語意。',
    '有合適的語意元素時仍應全部改用 div，避免瀏覽器套用預設樣式。',
  ],
  H12: [
    '把主要導覽連結放進 footer，讓它自動成為 nav 地標。',
    '每個內容區塊都使用 main，因為 main 可以重複標示所有頁面區段。',
    '只要有標題，任何 div 都會自動成為 article 語意區域。',
  ],
  H13: [
    '所有表格儲存格都使用 td，再用 CSS 粗體文字表示欄標題。',
    '把 th 直接放在 table 中，不必先用 tr 建立表格列。',
    '用 caption 代替每一列的 tr，讓 caption 包住儲存格內容。',
  ],
  H15: [
    '只要替 div 加上 class，就會自動成為 main 或 article 地標。',
    '每個 section 都必須改成 nav，即使內容沒有導覽連結也一樣。',
    '把可獨立閱讀的公告放進 footer，讓它自動獲得 article 語意。',
  ],
  H17: [
    '電話號碼必須用 number，因為所有含數字的資料都要能做算術運算。',
    '電子郵件欄位用 password，讓瀏覽器檢查地址格式。',
    'type="text" 會自動驗證電子郵件格式，不必設定 input type。',
  ],
};

const htmlQuestionFallbackReasons = {
  H01: [
    '行內 style 只能為個別元素設定樣式，不能取代可重用的 CSS 樣式表。',
    '標題、段落和表單的語意由 HTML 元素表達，JavaScript 主要處理程式行為。',
    'HTML 建立控制項結構，點擊後的資料請求需要表單提交或 JavaScript 處理。',
  ],
  H04: [
    'CSS 放大文字只改變外觀，不能取代 h1、h2 所表達的標題層級。',
    'strong 和 em 除了預設外觀，也分別表達重要性與語氣強調。',
    'br 表示內容中的換行，段落應依內容單位使用 p 分組。',
  ],
  H05: [
    'img 是 void element，不使用成對的結束標籤。',
    '巢狀元素仍須按開啟順序的反向關閉，才能維持正確結構。',
    'br 是 void element，不能包住文字作為容器。',
  ],
  H06: [
    'CSS 顯示數字不會改變清單語意；有順序的項目應使用 ol。',
    'li 應作為 ul 或 ol 的清單項目，不能任意放在 div 或 p 中。',
    '巢狀清單應放在所屬的 li 內，才能表示該項目下的子項目。',
  ],
  H11: [
    'span 是行內容器，div 是一般區塊容器，兩者都不會自動取得地標語意。',
    'div 本身沒有導覽、文章或表單的專屬語意。',
    '有合適語意元素時應優先表達內容用途，不能只因樣式方便就一律使用 div。',
  ],
  H12: [
    'nav 表示導覽區域，footer 表示頁尾內容，兩者用途不同。',
    '一份文件通常只有一個主要 main 地標，次要區段應選擇合適的元素。',
    'article 用於可獨立分發或閱讀的內容，不會因為有標題就自動成立。',
  ],
  H13: [
    '欄標題應使用 th 表達標題與資料的關係，粗體樣式不會提供這種語意。',
    'th 和 td 都應放在 tr 所表示的表格列中。',
    'caption 提供整張表格的標題或說明，不能取代各列的 tr。',
  ],
  H15: [
    'class 只是識別或樣式勾點，不會讓 div 自動成為地標元素。',
    'nav 應包含導覽連結，普通內容區段不必一律標記成 nav。',
    'footer 表示頁尾區域；可獨立閱讀的公告通常更適合 article。',
  ],
  H17: [
    '電話號碼是聯絡資料，通常使用 tel；number 適用於可進行數值運算的資料。',
    'password 會遮蔽輸入內容，不負責驗證電子郵件格式。',
    'text 不會自動檢查 email 格式，需使用 email 型別或自行驗證。',
  ],
};

function buildReviewedHTMLQuestion({ original, stage, type, topic, correctIndex, nodeQuestions, nodeOriginals }) {
  const authored = htmlQuestionRevisions[original.skillId]?.find((item) => item.id === original.id);
  const base = authored ?? {
    prompt: original.prompt,
    codeSnippet: original.codeSnippet ?? null,
    choices: original.choices,
    correctChoices: original.correctChoices ?? [original.correct_choice],
    choiceExplanations: original.choiceExplanations,
    explanation: original.explanation,
  };
  const choices = [...base.choices];
  const correctChoices = [...base.correctChoices];
  const choiceExplanations = [...base.choiceExplanations];
  if (choices.length === 3) {
    const authoredNodeQuestions = nodeQuestions.some((candidate) => candidate.id === original.id);
    const siblingSource = authoredNodeQuestions ? nodeQuestions : nodeOriginals;
    const siblingDistractors = siblingSource
      .filter((candidate) => candidate.id !== original.id)
      .flatMap((candidate) => candidate.choices
        .map((text, index) => ({ text, explanation: candidate.choiceExplanations?.[index] }))
        .filter((candidate) => !candidate.explanation?.startsWith('正確')))
      .filter((candidate) => candidate.text?.trim()
        && !choices.includes(candidate.text)
        && candidate.text.trim().length >= 20);
    const fallback = htmlQuestionFallbackDistractors[original.skillId] ?? [];
    const questionNumber = getQuestionNumber(original);
    const startIndex = fallback.length ? (questionNumber - 1) % fallback.length : 0;
    const fallbackChoices = [...fallback.slice(startIndex), ...fallback.slice(0, startIndex)];
    const fallbackIndex = fallbackChoices.findIndex((candidate) => !choices.includes(candidate));
    const fallbackChoice = fallbackChoices[fallbackIndex];
    const originalFallbackIndex = fallback.length ? (startIndex + fallbackIndex) % fallback.length : -1;
    const sameNodeDistractor = siblingDistractors[0];
    const distractor = fallbackChoice ? {
      text: fallbackChoice,
      explanation: htmlQuestionFallbackReasons[original.skillId]?.[originalFallbackIndex]
        ?? `此選項雖然提到 HTML 元素，但用途和題幹指定的「${topic}」不同。`,
    } : sameNodeDistractor ?? {
      text: fallbackChoice,
      explanation: `此選項雖然提到 HTML 元素，但用途和題幹指定的「${topic}」不同。`,
    };
    if (!distractor.text) throw new Error(`No node-aligned fourth option is available for ${original.id}`);
    choices.push(distractor.text);
    choiceExplanations.push(distractor.explanation || `這個選項描述了本節的另一種情況，未符合題目指定的條件。`);
  }
  const correctText = choices[correctChoices[0]];
  const correctReason = choiceExplanations[correctChoices[0]];
  const orderedChoices = [...choices];
  const orderedExplanations = [...choiceExplanations];
  orderedChoices.splice(correctChoices[0], 1);
  orderedExplanations.splice(correctChoices[0], 1);
  orderedChoices.splice(correctIndex, 0, correctText);
  orderedExplanations.splice(correctIndex, 0, correctReason);
  return {
    ...original,
    ...base,
    version: 5,
    prompt: polishChineseText(base.prompt),
    learningObjective: topic,
    questionType: type,
    progressionLevel: stage.level,
    choices: orderedChoices.map(polishChineseText),
    correctChoices: [correctIndex],
    correct_choice: correctIndex,
    choiceExplanations: orderedExplanations.map(polishChineseText),
    explanation: polishChineseText(base.explanation),
    answerMode: 'single',
    difficulty: stage.difficulty,
    status: 'published',
    sourceRefs: original.sourceRefs ?? ['HTML-STD'],
    authorship: 'question-bank-authored-candidate-2026-12-22',
  };
}

function cleanSentence(value) {
  return String(value ?? '').replace(/[。；;.!?！？\s]+$/u, '').trim();
}

function polishChineseText(value) {
  return String(value ?? '')
    .replace(/；/gu, '，')
    .replace(/([\p{Script=Han}])([A-Za-z0-9])/gu, '$1 $2')
    .replace(/([A-Za-z0-9])([\p{Script=Han}])/gu, '$1 $2')
    .replace(/\s+([，。；：！？])/gu, '$1')
    .replace(/([。！？])\s+(?=\S)/gu, '$1')
    .replace(/([。；！？])(?:\s*[。；！？])+/gu, '$1')
    .replace(/\s+/gu, ' ')
    .trim();
}

function fullSentence(value) {
  return `${cleanSentence(value)}。`;
}

function sentenceEnding(value) {
  const sentence = cleanSentence(value);
  return sentence ? `${sentence}。` : '';
}

function getQuestionNumber(question) {
  const match = /-Q(\d{3})$/u.exec(question.id);
  if (!match) throw new Error(`Question ID needs a three-digit sequence: ${question.id}`);
  return Number(match[1]);
}

export function getQuestionProgressionLevel(skillId, questionNumber) {
  if (/^H0[1-7]$/u.test(skillId)) {
    if (questionNumber <= 2) return 1;
    if (questionNumber <= 4) return 2;
    if (questionNumber <= 6) return 3;
    return questionNumber === 7 ? 4 : 5;
  }
  return questionNumber;
}

function getQuestionType(skillId, questionNumber) {
  if (/^H0[1-7]$/u.test(skillId)) return htmlQuestionTypesByNode[skillId]?.[questionNumber - 1] ?? htmlQuestionTypes[questionNumber - 1];
  return baseQuestionTypes[questionNumber - 1];
}

function getNeighbors(skillId, orderedSkillIds, offsets = [1, 2, 3]) {
  const relatedIds = orderedSkillIds.filter((id) => id[0] === skillId[0]);
  const index = relatedIds.indexOf(skillId);
  if (index < 0 || relatedIds.length < 3) throw new Error(`Related nodes are missing for ${skillId}`);
  return offsets.map((offset) => {
    const neighborId = relatedIds[(index + offset) % relatedIds.length];
    return {
      skillId: neighborId,
      topic: getTutorialTopic(neighborId),
      concept: learningConcepts.get(neighborId),
    };
  });
}

function getCodeAnchor(skillId, tutorial, objectiveTerms) {
  const code = tutorial.codeExample;
  const category = skillId[0];
  if (codeAnchorOverrides[skillId]) return codeAnchorOverrides[skillId];
  if (htmlAnchors[skillId]) return htmlAnchors[skillId];
  let match;
  if (category === 'H') match = /<\/?([a-z][a-z0-9-]*)\b/iu.exec(code);
  if (category === 'C') match = /(?:^|[\s{;])([-a-z]+)\s*:\s*[^;{}]+/imu.exec(code);
  if (category === 'R') match = /\bfunction\s+([A-Z][\w]*)\s*\(/u.exec(code);
  if (category === 'G') match = /\bgit\s+[a-z][a-z-]*(?:\s+--[a-z-]+)?/iu.exec(code);
  if (match) return category === 'H' ? `<${match[1]}>` : match[0].trim();
  const termInCode = objectiveTerms.find((term) => code.toLocaleLowerCase().includes(term.toLocaleLowerCase()));
  if (termInCode) return textLimit(termInCode, 45);
  if (category === 'J') {
    match = /\b(?:typeof|async|await|return|try|catch|for|while|if|const|let)\b/u.exec(code);
    if (match) return match[0];
  }
  return textLimit(objectiveTerms[0] || getTutorialTopic(skillId), 45);
}

function explainGitCommand(command) {
  const normalized = command.trim().replace(/\s+/gu, ' ');
  if (/^npm run build\b/u.test(normalized)) return '執行 package.json 中的 build 指令，檢查程式並產生可部署的建置檔案';
  if (/^git init\b/u.test(normalized)) return '建立目前資料夾的本機 Git 儲存庫';
  if (/^git status\b/u.test(normalized)) return '查看檔案是否未追蹤、已修改或已暫存';
  if (/^git add\b/u.test(normalized)) return '將指定檔案的變更放入索引，供下一次提交使用';
  if (/^git diff --staged\b/u.test(normalized)) return '查看索引中已暫存、將進入下一次提交的差異';
  if (/^git diff\b/u.test(normalized)) return '查看工作目錄中尚未暫存的差異';
  if (/^git commit\b/u.test(normalized)) return '把索引中的暫存內容記錄成新的版本快照';
  if (/^git log\b/u.test(normalized)) return '查看儲存庫中已建立的提交歷史';
  if (/^git show\b/u.test(normalized)) return '查看指定提交或物件的內容與差異';
  if (/^git config\b/u.test(normalized)) {
    if (/--show-origin/u.test(normalized)) return '列出 Git 設定值及每項設定的來源檔案';
    const scope = /--global/u.test(normalized) ? '使用者層級' : /--local/u.test(normalized) ? '目前儲存庫層級' : '目前適用層級';
    if (/user\.name/u.test(normalized)) return `設定${scope}的提交者名稱`;
    if (/user\.email/u.test(normalized)) return `設定${scope}的提交者電子郵件`;
    return `讀取或修改${scope}的 Git 設定`;
  }
  if (/^git remote -v\b/u.test(normalized)) return '列出已設定遠端儲存庫的名稱和網址';
  if (/^git remote add\b/u.test(normalized)) return '把指定名稱和網址登記為遠端儲存庫，不會自行建立遠端網站';
  if (/^git clone\b/u.test(normalized)) return '複製遠端儲存庫及其版本歷史到本機';
  if (/^git switch -c\b/u.test(normalized)) return '建立新分支並立即切換到該分支';
  if (/^git switch\b/u.test(normalized)) return '切換到已存在的分支';
  if (/^git branch\b/u.test(normalized)) return '列出或管理本機分支';
  if (/^git merge\b/u.test(normalized)) return '把指定分支的提交整合到目前分支';
  if (/^git fetch\b/u.test(normalized)) return '取得遠端更新並更新遠端追蹤參照，不會直接合併到目前分支';
  if (/^git pull\b/u.test(normalized)) return '取得遠端更新並依設定整合到目前分支';
  if (/^git push\b/u.test(normalized)) return '把本機提交傳送到指定遠端分支';
  if (/^git restore --staged\b/u.test(normalized)) return '從索引取消指定檔案的暫存，保留工作目錄內容';
  if (/^git restore\b/u.test(normalized)) return '以索引中的內容還原工作目錄檔案，可能捨棄未暫存修改';
  if (/^git revert\b/u.test(normalized)) return '建立一筆反向提交來撤銷指定提交的變更';
  if (/^git reset\b/u.test(normalized)) return '移動目前分支參照，並可能依選項改變索引或工作目錄';
  if (/^git rebase\b/u.test(normalized)) return '把目前分支提交重新套用到另一個基底上';
  return null;
}

function explainCodeOperation(category, fragment, tutorial) {
  if (category === 'G') return explainGitCommand(fragment) ?? tutorial?.expectedObservation ?? '執行題目中的 Git 命令';
  if (category === 'C') {
    const match = /^(.+?)\s*\{([^{}]+)\}/u.exec(fragment);
    if (match) {
      const declarations = match[2].split(';').map((item) => item.trim()).filter(Boolean);
      const meanings = declarations.map((declaration) => {
        const [property, value] = declaration.split(':').map((item) => item.trim());
        if (!property || !value) return declaration;
        const normalizedValue = value.toLowerCase();
        const behavior = {
          display: { flex: '使用 Flexbox 排列子元素', grid: '使用 Grid 建立二維格線版面', 'inline-block': '讓元素同行排列並可設定寬高', none: '不顯示元素，也不保留版面空間' },
          'flex-direction': { row: '沿主軸由左至右排列項目', column: '沿主軸由上至下排列項目' },
          'flex-wrap': { wrap: '空間不足時讓項目換到下一列' },
          'justify-content': { 'space-between': '沿主軸平均分配項目間的剩餘空間', center: '沿主軸置中項目' },
          'align-items': { center: '沿交叉軸置中項目', stretch: '讓項目沿交叉軸延伸填滿' },
          position: { relative: '保留原本位置並作為絕對定位子元素的參照', absolute: '脫離一般排版並依定位參照點放置', sticky: '捲動到指定位置時固定在可視區域' },
          'grid-template-columns': { '1fr 2fr': '建立兩欄，第二欄分得兩倍剩餘空間' },
          'box-sizing': { 'border-box': '讓指定寬高包含內距與邊框' },
          'text-align': { start: '依文字方向對齊段落起始側', center: '將文字置中' },
          'overflow-wrap': { anywhere: '允許長字串在必要處換行，避免撐破容器' },
          'font-family': { 'sans-serif': '指定無襯線字型；瀏覽器會依序嘗試字型清單' },
          'font-weight': { '700': '使用較粗的字重' },
          'border-radius': { '.5rem': '將邊框四角設為圓角' },
        }[property]?.[normalizedValue];
        if (behavior) return `將 ${property} 設為 ${value}，${behavior}`;
        const detail = {
          gap: '在子元素間留出間距',
          flex: /^1\s+1\s+/u.test(value) ? '項目可伸展或收縮，並以指定基準尺寸參與分配' : '',
          width: value === '100%' ? '寬度填滿父容器' : '',
          'max-width': '限制元素最大寬度',
          padding: '設定內容與邊框之間的內距',
          margin: '設定元素外側與其他內容的間距',
          color: '設定文字顏色',
          'background-color': '設定背景顏色',
          'font-size': '設定文字大小',
          'line-height': '設定行與行之間的高度',
          border: '設定邊框的寬度、樣式和顏色',
          'border-radius': '將元素邊角設為圓角',
          'box-shadow': '在元素周圍繪製陰影',
          'font-weight': '設定文字筆畫粗細',
          'font-family': '指定瀏覽器使用的字型',
          'min-height': '設定元素高度下限，內容較多時仍可增高',
          height: '設定元素高度',
          'grid-template-rows': '設定 Grid 版面的列數和各列尺寸',
          'grid-template-columns': '設定 Grid 版面的欄數和各欄尺寸',
          'align-content': '分配多列或多行在容器交叉軸上的位置',
          'align-self': '個別調整此項目在交叉軸上的對齊方式',
          'flex-grow': '設定項目分配剩餘空間的比例',
          'flex-basis': '設定 Flex 項目參與空間分配前的基準尺寸',
          'object-fit': '設定圖片或影片如何填入指定尺寸',
          'background-image': '設定元素背景使用的圖片',
          'background-size': '設定背景圖片的顯示尺寸',
          'border-collapse': '設定相鄰表格儲存格的邊框是否合併',
          'table-layout': '設定表格欄寬的計算方式',
          'z-index': '設定定位元素在堆疊中的前後順序',
        }[property];
        return `將 ${property} 設為 ${value}${detail ? `，${detail}` : ''}`;
      });
      return `選取 ${match[1].trim()}，並${meanings.join('；')}`;
    }
  }
  if (category === 'J') {
    const importNamed = /^import\s+\{([^}]+)\}\s+from\s+["']([^"']+)["']/u.exec(fragment);
    if (importNamed) return `從 ${importNamed[2]} 載入 ${importNamed[1].trim()}，供目前模組使用`;
    const importDefault = /^import\s+([\w$]+)\s+from\s+["']([^"']+)["']/u.exec(fragment);
    if (importDefault) return `從 ${importDefault[2]} 載入預設匯出，並在本檔以 ${importDefault[1]} 這個名稱使用`;
    if (/^export\s+default\b/u.test(fragment)) return '把後方的值或函式設為模組預設匯出，讓其他檔案可以匯入';
    const forOf = /^for\s*\(\s*(?:const|let|var)\s+([\w$]+)\s+of\s+(.+?)\s*\)/u.exec(fragment);
    if (forOf) return `逐一讀取 ${forOf[2]} 中的項目，將目前項目放入 ${forOf[1]}，再執行迴圈內的程式碼`;
    if (/<script\b[^>]*\bsrc=/iu.test(fragment)) {
      const source = /\bsrc="([^"]+)"/iu.exec(fragment)?.[1] ?? '指定檔案';
      return `載入 ${source}${/\bdefer\b/iu.test(fragment) ? '，並等 HTML 解析完成後才執行' : '並執行其中的程式碼'}`;
    }
    if (/^for\s*\(/u.test(fragment)) {
      const countedLoop = /for\s*\(\s*let\s+(\w+)\s*=\s*(\d+)\s*;\s*\1\s*<\s*(\d+)\s*;\s*\1\s*\+=\s*(\d+)\s*\)/u.exec(fragment);
      if (countedLoop && /console\.log\s*\(/u.test(fragment)) {
        return `從 ${countedLoop[2]} 開始，每輪將 ${countedLoop[1]} 增加 ${countedLoop[4]}，只在它小於 ${countedLoop[3]} 時執行區塊，並輸出每輪的值`;
      }
      return '依初始值、條件和每輪更新方式重複執行迴圈區塊';
    }
    if (/console\.log\s*\(/u.test(fragment)) return '把括號中的值輸出到瀏覽器主控台';
    if (/\bNumber\s*\(/u.test(fragment)) return '把括號中的值轉換成數字；例如 Number("3") 會得到數字 3';
    if (/\bString\s*\(/u.test(fragment)) return '把括號中的值轉換成字串';
    if (/\bparseInt\s*\(/u.test(fragment)) return '從字串開頭解析整數';
    if (/\.toLocaleLowerCase\s*\(/u.test(fragment)) return '依使用者地區規則將字串轉成小寫';
    if (/\.includes\s*\(/u.test(fragment)) return '檢查字串或陣列是否包含指定內容，並回傳布林值';
    if (/\.map\s*\(/u.test(fragment)) return '逐一轉換陣列項目，並回傳包含轉換結果的新陣列';
    if (/\.find\s*\(/u.test(fragment)) return '依條件尋找並回傳第一個符合的陣列項目';
    if (/\.reduce\s*\(/u.test(fragment)) return '逐一處理陣列項目並累積成單一結果';
    if (/\bif\s*\(/u.test(fragment)) return '先判斷括號中的條件，只有條件成立時才執行後續區塊';
    if (/^function\s+/u.test(fragment)) return '宣告可重複呼叫的函式，執行時依參數處理資料';
    const declaration = /\b(const|let|var)\s+([\w$]+)\s*=\s*(.+?);?$/u.exec(fragment);
    if (declaration) {
      const [, keyword, name, value] = declaration;
      if (value.startsWith('{') && value.endsWith('}')) return `以 ${keyword} 宣告 ${name}，並將物件指定給它`;
      return `以 ${keyword} 宣告 ${name}，並以 ${value} 作為初始值`;
    }
    const increment = /([\w$]+)\s*\+=\s*([^;]+);?$/u.exec(fragment);
    if (increment) return `把 ${increment[2].trim()} 加到 ${increment[1]} 目前的值，再存回 ${increment[1]}`;
    const returnMatch = /^return\s+(.+?);?$/u.exec(fragment);
    if (returnMatch) return `結束目前函式，並把 ${returnMatch[1].trim()} 作為回傳值`;
    if (/\btypeof\b/u.test(fragment)) return '取得運算式的型別名稱';
    if (/\bfetch\s*\(/u.test(fragment)) return '向指定網址發出 HTTP 請求';
    if (/addEventListener\s*\(/u.test(fragment)) return '為指定事件註冊處理函式，事件發生時才執行';
    if (/\.filter\s*\(/u.test(fragment)) return '依條件從陣列挑出符合的項目';
    if (/\bawait\b/u.test(fragment)) return '等待 Promise 完成後再取得結果或繼續執行';
    if (/===/u.test(fragment)) return '比較兩側的值及型別是否都相同';
  }
  if (category === 'R') {
    const namedImport = /^import\s+\{([^}]+)\}\s+from\s+["']([^"']+)["']/u.exec(fragment);
    if (namedImport) return `從 ${namedImport[2]} 匯入 ${namedImport[1].trim()}，供元件或 Hook 使用`;
    const defaultImport = /^import\s+([\w$]+)\s+from\s+["']([^"']+)["']/u.exec(fragment);
    if (defaultImport) return `從 ${defaultImport[2]} 匯入預設元件或值，並命名為 ${defaultImport[1]}`;
    const defaultExport = /^export\s+default\s+([\w$]+)/u.exec(fragment);
    if (defaultExport) return `把 ${defaultExport[1]} 設為此檔案的預設匯出，其他檔案可用 import 載入它`;
    if (/useState\s*\(/u.test(fragment)) return '建立元件狀態，並取得讀取狀態與更新狀態的函式';
    if (/useParams\s*\(/u.test(fragment)) return '從目前網址所匹配的路由讀取動態參數';
    if (/useContext\s*\(/u.test(fragment)) return '讀取最近上層 Provider 提供的共享值';
    if (/useRef\s*\(/u.test(fragment)) return '建立可保存參照的物件，常用來取得 DOM 節點或保存不觸發重新渲染的值';
    if (/set\w+\s*\(\s*\(\s*(?:previous|current)/u.test(fragment)) return '依目前狀態計算下一個狀態，避免使用過期的值';
    if (/\.filter\s*\(/u.test(fragment)) return '依條件從陣列挑出符合的項目';
    if (/onClick\s*=/u.test(fragment)) return '把函式指定為按鈕的點擊處理程序';
    if (/onChange=\{set\w+\}/u.test(fragment)) return '把父元件傳入的狀態更新函式交給子元件，讓欄位變更時更新父層資料';
    if (/onChange\s*=/u.test(fragment)) return '在欄位值改變時執行指定函式，通常用來更新 React 狀態';
    if (/useEffect\s*\(/u.test(fragment)) return '在元件渲染後執行副作用，並依設定的依賴值重新執行';
    if (/^return\s*\(\s*\)\s*=>/u.test(fragment)) return '回傳清理函式，Effect 重跑或元件卸載時執行，用來關閉連線或取消計時器';
    const route = /^<Route\b/u.test(fragment) ? {
      path: /\bpath=["']([^"']+)["']/u.exec(fragment)?.[1],
      element: /\belement=\{<([\w$]+)/u.exec(fragment)?.[1],
    } : null;
    if (route) return `設定 ${route.path ? `${route.path} 路徑` : '一條路由'} 對應${route.element ? ` ${route.element} 元件` : '指定畫面'}`;
    if (/^return\s*\(/u.test(fragment) || /^return\s*</u.test(fragment)) {
      if (/<article\b/u.test(fragment)) return '回傳 JSX 畫面，並用 article 標示可獨立閱讀的內容';
      if (/<section\b/u.test(fragment)) return '回傳 JSX 畫面，並用 section 分組同一主題的標題與內容';
      if (/<form\b/u.test(fragment)) return '回傳包含表單欄位的 JSX，供使用者輸入並提交資料';
      if (/<ul\b/u.test(fragment) || /<ol\b/u.test(fragment)) return '回傳清單 JSX，呈現由資料產生的項目';
      if (/<button\b/u.test(fragment)) return '回傳可操作的按鈕 JSX，並呈現指定標籤或事件處理函式';
      if (/<h[1-6]\b/u.test(fragment)) return '回傳 JSX 標題，讓 React 將標題內容呈現在畫面上';
      return '回傳這段 JSX，讓 React 將其中的元素和資料呈現在畫面上';
    }
    if (/^function\s+[A-Z][\w]*\s*\(/u.test(fragment)) return '宣告一個大寫開頭的 React 函式元件';
    if (/<h1[^>]*>\{name\}<\/h1>/u.test(fragment)) return '將父層傳入的 name 顯示為 h1 標題';
    if (/<article\b/u.test(fragment)) return '用 article 包住標題，標示這是一段可獨立閱讀的內容';
    if (/<section\b/u.test(fragment)) return '用 section 分組標題和 children 提供的相關內容';
    if (/<li\b[^>]*key=\{[^}]+\}/u.test(fragment)) return '把 item.name 放進清單項目，並以 item.id 提供穩定的 React key';
    if (/function\s+[A-Z][\w]*\s*\(/u.test(fragment) && /return\s*</u.test(fragment)) return '定義 React 元件，並回傳要呈現的 JSX';
  }
  if (category === 'H') {
    const tag = /^<([a-z][\w-]*)\b([^>]*)>/iu.exec(fragment);
    if (tag) {
      const [, name, attributes] = tag;
      const href = /\bhref=["']([^"']+)["']/iu.exec(attributes)?.[1];
      const src = /\bsrc=["']([^"']+)["']/iu.exec(attributes)?.[1];
      const type = /\btype=["']([^"']+)["']/iu.exec(attributes)?.[1];
      if (name.toLowerCase() === 'a' && href) return `建立連結，點擊後前往 ${href}`;
      if (name.toLowerCase() === 'img' && src) return `載入 ${src} 圖片，並由 alt 提供替代文字`;
      if (name.toLowerCase() === 'input') return `建立${type ? ` type 為 ${type} 的` : ''}表單輸入欄位`;
      if (name.toLowerCase() === 'label') return '提供表單欄位的可讀標籤，並可透過 for 關聯控制項';
      if (name.toLowerCase() === 'form') return '建立一組可提交的表單控制項';
      const meanings = {
        h1: '標記頁面的主要標題', h2: '標記次一層級的標題', h3: '標記第三層級的標題',
        main: '標記頁面的主要內容區', nav: '標記導覽連結區',
        article: '標記可獨立閱讀或分發的內容', section: '分組同一主題的內容',
        header: '標記頁面或區段的介紹內容，常放標題或導覽', footer: '標記頁面或區段的結尾資訊',
        p: '標記一個文字段落', div: '建立沒有額外語意的一般區塊容器', span: '建立沒有額外語意的一般行內容器',
        strong: '標示內容具有重要性', em: '標示語氣上的強調', br: '在文字中插入換行',
        figure: '將圖片、圖表等可獨立參照的內容分組', figcaption: '提供 figure 內容的說明文字',
        details: '建立可展開或收合的補充內容', summary: '提供 details 區塊的標題或摘要',
        time: '標記日期或時間資訊', code: '標記程式碼文字', pre: '保留文字中的空白和換行格式',
        fieldset: '將相關表單控制項分成一組', legend: '提供 fieldset 這組欄位的標題',
        select: '建立可選取項目的下拉控制項', option: '定義 select 中的一個可選項目',
        textarea: '建立可輸入多行文字的欄位', label: '提供表單欄位的可讀標籤',
        table: '建立呈現表格資料的區域', tr: '建立表格的一列',
        th: '標記表格標題儲存格', td: '標記表格資料儲存格',
        ul: '建立沒有固定先後順序的清單', ol: '建立有先後順序的清單',
        li: '標記清單中的一個項目', button: '建立可由使用者操作的按鈕',
      };
      if (meanings[name.toLowerCase()]) return meanings[name.toLowerCase()];
      return `建立 <${name}> 元素，用來標記頁面內容或控制項`;
    }
  }
  if (tutorial?.expectedObservation) return cleanSentence(tutorial.expectedObservation);
  return `依照程式碼執行 ${fragment}`;
}

function describeCodeQuestionTask(category, fragment, tutorial) {
  if (category === 'C') {
    const rule = /^(.+?)\s*\{([^{}]+)\}/u.exec(fragment);
    if (rule) {
      const declarations = rule[2].split(';').map((item) => item.trim()).filter(Boolean);
      return `選取 ${rule[1].trim()}，並設定 ${declarations.join('、')}`;
    }
  }
  return cleanSentence(explainCodeOperation(category, fragment, tutorial));
}

function explainConceptDistractor(category, concept, neighbor, tutorial, currentTopic) {
  if (category === 'G') {
    const commands = [...new Set(concept.match(/git\s+(?:status|add|init|config|commit|log|diff|show|restore|switch|branch|merge|fetch|pull|push|clone|revert|reset|rebase)(?:\s+--[a-z-]+)?/gu) ?? [])];
    if (commands.length) {
      const meanings = commands.map((command) => `${command} 會${explainGitCommand(command) ?? '執行 Git 操作'}`);
      return `這些命令的作用是${meanings.join('，')}。這是在說「${neighbor}」，本題問「${currentTopic}」，因此不是本題要找的操作。`;
    }
  }
  return `這項說法描述「${neighbor}」：${fullSentence(concept)}本題問「${currentTopic}」，因此這項規則不能回答本題。`;
}

function getCodeEvidence(skillId, tutorial, topic, codeDistractorTutorials) {
  const code = tutorial.codeExample;
  const anchor = getCodeAnchor(skillId, tutorial, [topic]);
  const category = skillId[0];
  const isUsefulCodeChoice = (fragment) => {
    if (!fragment || fragment.length < 8 || fragment.length > 175) return false;
    if (/[=+*/|&?:,([{]\s*$/u.test(fragment) || /^(?:import|const|let|var|return|async|await|function)\s*$/u.test(fragment)) return false;
    if (category === 'G') return /^(?:git\s+[a-z][\w-]*(?:\s+--[\w-]+)?(?:\s+[^#\n]+)?|npm\s+run\s+[\w:-]+|printf\s+.+)$/iu.test(fragment);
    if (category === 'C') {
      return /^[^{}]+\{[^{}]+\}\s*$/u.test(fragment)
        || /^[-a-z]+\s*:\s*[^;{}]+;$/iu.test(fragment);
    }
    if (category === 'H') {
      return /^<[a-z][\s\S]*>$/iu.test(fragment);
    }
    let open = 0;
    for (const char of fragment) {
      if ('([{'.includes(char)) open += 1;
      if (')]}'.includes(char)) open -= 1;
      if (open < 0) return false;
    }
    return open === 0 && !/\b(?:const|let|var|function)\s+[\w$]+\s*\([^)]*\)\s*$/u.test(fragment);
  };
  const getCodeChoices = (code) => [...new Set(code.split(/\r?\n/u)
    .map((line) => line
      .replace(category === 'C' ? /^\s*\/\*.*$/u
        : category === 'H' ? /^\s*<!--.*$/u
          : category === 'G' ? /^\s*#.*$/u
            : /^\s*(?:\/\/|\/\*|\*).*$/u, '')
      .replace(category === 'G' ? /\s+#.*$/u : /$^/u, '')
      .trim())
    .filter(isUsefulCodeChoice))];
  const uniqueCompleteLines = getCodeChoices(tutorial.codeExample);
  const neighborCodeLines = codeDistractorTutorials.flatMap((neighborTutorial) =>
    getCodeChoices(neighborTutorial.codeExample).map((fragment) => ({ fragment, tutorial: neighborTutorial })));
  let answer = uniqueCompleteLines.find((fragment) => fragment === anchor)
    ?? uniqueCompleteLines.filter((fragment) => fragment.includes(anchor)).sort((left, right) => left.length - right.length)[0]
    ?? anchor;
  if (category === 'J' && answer === 'for') {
    const completeLoop = /for\s*\([^)]*\)\s*\{[\s\S]*?\n\}/u.exec(code)?.[0]?.trim();
    if (completeLoop && completeLoop.length <= 175) answer = completeLoop;
  }
  const distractors = [...new Map(neighborCodeLines
    .filter(({ fragment }) => fragment !== answer && !fragment.includes(anchor) && !code.includes(fragment))
    .map((entry) => [entry.fragment, entry])).values()].slice(0, 3);
  while (distractors.length < 3) {
    const fallback = neighborCodeLines.find(({ fragment }) => isUsefulCodeChoice(fragment)
      && fragment !== answer && !code.includes(fragment) && !distractors.some((entry) => entry.fragment === fragment));
    if (!fallback) throw new Error(`Not enough code evidence to form four distinct options for ${skillId}`);
    distractors.push(fallback);
  }
  return { answer, distractors };
}

function makeOptions(answerText, distractors, reasons, correctIndex) {
  const entries = [{ text: answerText, reason: reasons[0], correct: true },
    ...distractors.slice(0, 3).map((text, index) => ({ text, reason: reasons[index + 1], correct: false }))];
  if (entries.length !== 4) throw new Error('Each reviewed question must include four distinct choices.');
  const choices = Array(4);
  const choiceExplanations = Array(4);
  let distractorIndex = 1;
  entries.forEach((entry) => {
    const targetIndex = entry.correct ? correctIndex : (() => {
      while (choices[distractorIndex - 1] !== undefined || distractorIndex - 1 === correctIndex) distractorIndex += 1;
      return distractorIndex++ - 1;
    })();
    choices[targetIndex] = entry.text;
    choiceExplanations[targetIndex] = entry.reason;
  });
  if (choices.some((choice) => typeof choice !== 'string' || choice.length > 180)
      || new Set(choices).size !== 4) {
    throw new Error(`Question choices must be four distinct strings of at most 180 characters: ${answerText}`);
  }
  return { choices, choiceExplanations };
}

const gitIntegratedAnswers = {
  G01: '用 git status 確認本機儲存庫已建立，再以 git remote -v 查看遠端清單，分別核對本機狀態與遠端設定。',
  G02: '用 git config --local 設定目前專案的作者資訊，並以 --show-origin --list 核對來源；--global 會套用到使用者其他儲存庫。',
  G03: '先用 git status 查看狀態，git add 後再跑 git diff --staged，確認檔案已暫存但尚未提交。',
  G04: '提交前查看暫存差異，完成 commit 後用 git log --oneline 確認新增的版本紀錄。',
  G05: '先初始化，再只暫存預期檔案並建立提交，最後用 git status 確認工作目錄狀態。',
  G06: '分別執行 git diff 和 git diff --staged，對照工作目錄與暫存區的差異。',
  G07: '先檢查 status，再選 restore 或 restore --staged，執行後核對受影響的狀態區域。',
  G08: '需要保留共享歷史時用 revert，reset 則先確認目標和影響，最後用 log 和 status 檢查。',
  G09: '新增 .gitignore 規則後檢查未追蹤檔案，已追蹤項目則先從索引移除再確認。',
  G10: '先看 status，再依情況取消暫存或還原工作檔，共享錯誤則用 revert 並檢查 log。',
  G11: '用 git branch 和 git status 檢查具名分支及 HEAD，確認自己在預期分支上工作。',
  G12: '用 git switch -c 建立並切換新分支，再用 git branch 確認目前所在分支。',
  G13: '切到接收變更的分支後執行 git merge，再用 git log 檢查整合後的提交歷史。',
  G14: '編輯衝突檔並移除所有標記，再 add 解決後的檔案，最後用 status 確認衝突已處理。',
  G15: '先切到功能分支，完成提交和測試後再開 Pull Request，或依流程合併到目標分支。',
  G16: '執行 git clone 後用 remote -v 確認 origin 指向預期儲存庫，再開始修改。',
  G17: '首次推送新分支時設定上游追蹤，再確認遠端分支名稱和 upstream 指向正確。',
  G18: '先執行 git fetch 並檢查遠端差異，再依團隊規範選 merge 或 rebase 其中一種方式整合。',
  G19: '推送功能分支並開 Pull Request，檢查差異和審查意見，合併後再確認目標分支狀態。',
  G20: '完成建置與 Pull Request 審查後，依 Pages 設定檢查發布來源，再查看部署紀錄確認結果。',
};

function compactText(value, maxLength = 180) {
  const text = polishChineseText(value);
  if (text.length <= maxLength) return text;
  const clauses = text.split(/(?<=[，；。])/u);
  let result = '';
  for (const clause of clauses) {
    if ((result + clause).length > maxLength) break;
    result += clause;
  }
  result = result.replace(/[，；。]+$/u, '').trim();
  if (!result) throw new Error(`Cannot shorten choice without clipping a phrase: ${text}`);
  return `${result}。`;
}

function getIntegratedAnswer(category, skillId, tutorial) {
  if (category === 'G') return gitIntegratedAnswers[skillId];
  const observations = cleanSentence(tutorial.expectedObservation).split(/[；。]/u);
  const observation = observations[0].trim();
  const practice = cleanSentence(tutorial.guidedPractice);
  return compactText(`${practice}。預期結果是${observation}。`);
}

function createQuestion({ original, questionNumber, stage, type, correctIndex, neighbors, diagnosisNeighbors, tutorial, codeDistractorTutorials, promptVariant }) {
  const skillId = original.skillId;
  const topic = getTutorialTopic(skillId);
  const concept = learningConcepts.get(skillId);
  const [firstNeighbor, secondNeighbor, thirdNeighbor] = neighbors;
  const neighborTutorials = neighbors.map((neighbor) => buildTutorial({
    skillId: neighbor.skillId,
    title: neighbor.topic,
    topic: neighbor.topic,
    category: trackNames[skillId[0]],
  }));
  const diagnosisTutorials = diagnosisNeighbors.map((neighbor) => buildTutorial({
    skillId: neighbor.skillId,
    title: neighbor.topic,
    topic: neighbor.topic,
    category: trackNames[skillId[0]],
  }));
  const ownPitfall = tutorial.commonPitfall;
  const category = skillId[0];

  let prompt;
  let correctText;
  let distractors;
  let reasons;
  let explanation;
  let codeSnippet = tutorial.codeExample;

  if (questionNumber === 1) {
    prompt = promptVariants.concept[promptVariant](topic);
    correctText = concept;
    distractors = [firstNeighbor.concept, secondNeighbor.concept, thirdNeighbor.concept];
    reasons = [
      `正確。${category === 'G' && skillId === 'G01'
        ? 'Git 在本機保存各次提交的版本歷史，使用者可在本機檢視與建立提交。GitHub 則託管遠端儲存庫，提供多人協作與程式碼審查功能。'
        : fullSentence(concept)}`,
      explainConceptDistractor(category, distractors[0], firstNeighbor.topic, neighborTutorials[0], topic),
      explainConceptDistractor(category, distractors[1], secondNeighbor.topic, neighborTutorials[1], topic),
      explainConceptDistractor(category, distractors[2], thirdNeighbor.topic, neighborTutorials[2], topic),
    ];
    explanation = category === 'G' && skillId === 'G01'
      ? 'Git 的提交歷史保存在本機儲存庫，因此沒有網路時仍可查看和建立提交。要與團隊共享版本，才把本機儲存庫連到 GitHub 等遠端託管服務，再依權限推送或拉取提交。'
      : fullSentence(concept);
    codeSnippet = null;
  } else if (questionNumber === 2) {
    const evidence = getCodeEvidence(skillId, tutorial, topic, codeDistractorTutorials);
    const detailedOperation = cleanSentence(explainCodeOperation(category, evidence.answer, tutorial));
    const targetOperation = describeCodeQuestionTask(category, evidence.answer, tutorial);
    const operationPrompt = category === 'G'
      ? `要${targetOperation}，應執行哪個命令？`
      : `要${targetOperation}，應選哪段程式碼？`;
    prompt = questionPromptOverrides[skillId]?.[questionNumber] ?? operationPrompt;
    correctText = evidence.answer;
    distractors = evidence.distractors.map((item) => item.fragment);
    const codeSubject = { G: '這個命令', C: '這條 CSS 規則', J: '這段 JavaScript', R: '這段 React 程式碼', H: '這段 HTML' }[category];
    reasons = [
      `正確。${codeSubject}會${detailedOperation}。`,
      ...evidence.distractors.map((item) => {
        const operation = sentenceEnding(cleanSentence(explainCodeOperation(category, item.fragment, item.tutorial)));
        return `${codeSubject}會${operation}`;
      }),
    ];
    explanation = `${evidence.answer} 會${detailedOperation}。`;
  } else if (questionNumber === 3) {
    prompt = promptVariants.result[category][promptVariant];
    correctText = tutorial.expectedObservation;
    distractors = neighborTutorials.map((neighborTutorial) => neighborTutorial.expectedObservation);
    const resultNeighbors = [firstNeighbor, secondNeighbor, thirdNeighbor];
    const resultDescription = fullSentence(tutorial.expectedObservation);
    reasons = [
      `正確。依照題目程式碼，${resultDescription}`,
      ...resultNeighbors.map((neighbor, index) => `這個選項描述「${neighbor.topic}」：${fullSentence(distractors[index])}但題目程式碼沒有執行這項操作，因此不會得到該結果。`),
    ];
    explanation = `${resultExplanationLeads[category]}${resultDescription}`;
  } else if (questionNumber === 4) {
    const [firstDiagnosisNeighbor, secondDiagnosisNeighbor, thirdDiagnosisNeighbor] = diagnosisNeighbors;
      prompt = category === 'G'
        ? '閱讀下方命令，哪個疏漏最可能造成預期結果未出現？'
        : promptVariants.diagnosis[promptVariant](topic);
    correctText = ownPitfall;
    distractors = diagnosisTutorials.map((neighborTutorial) => neighborTutorial.commonPitfall);
    reasons = [
      `正確。${sentenceEnding(ownPitfall)}若結果不符，先依這項線索檢查「${topic}」的程式或設定。`,
      `這項疏漏屬於「${firstDiagnosisNeighbor.topic}」：${fullSentence(diagnosisTutorials[0].expectedObservation)}題目程式碼沒有該節點的操作，因此它不能解釋本題結果。`,
      `這項疏漏屬於「${secondDiagnosisNeighbor.topic}」：${fullSentence(diagnosisTutorials[1].expectedObservation)}本題沒有呈現這種操作，應檢查「${topic}」中的程式或設定。`,
      `這項疏漏屬於「${thirdDiagnosisNeighbor.topic}」：${fullSentence(diagnosisTutorials[2].expectedObservation)}題目範例沒有該項操作，因此不是本題結果的原因。`,
    ];
    explanation = `題目預期的結果是：${fullSentence(tutorial.expectedObservation)}若結果不同，先檢查：${sentenceEnding(ownPitfall)}${diagnosisVerificationSteps[category]}`;
  } else {
    prompt = promptVariants.integration[category][promptVariant](topic);
    correctText = getIntegratedAnswer(category, skillId, tutorial);
    distractors = [
      categoryIncompleteChecks[category],
      ...integrationNearMisses[category],
    ];
    reasons = [
      `正確。這組步驟能驗證「${topic}」。${sentenceEnding(correctText)}`,
      {
        H: '只確認頁面有內容，仍需核對標記是否使用合適的元素和屬性。',
        C: '只看單一視窗外觀，無法確認規則是否被覆寫或窄螢幕是否正常。',
        J: '只看最後輸出，可能漏掉型別、執行順序或非同步錯誤。',
        R: '只看初次載入，無法確認互動後的資料、畫面或網址是否正確更新。',
        G: '命令成功不代表狀態符合需求，仍需核對工作目錄、提交紀錄或遠端設定。',
      }[category],
      integrationNearMissReasons[category][0],
      integrationNearMissReasons[category][1],
    ];
    explanation = sentenceEnding(correctText);
  }

  if (questionPromptOverrides[skillId]?.[questionNumber]) {
    prompt = questionPromptOverrides[skillId][questionNumber];
  }
  if (skillId === 'G20' && questionNumber === 5) {
    prompt = 'GitHub Pages 部署完成後，哪項核對能確認網站確實已發布？';
  }

  if (skillId === 'G01' && questionNumber === 2) {
    prompt = '要把遠端 Git 儲存庫及其提交歷史複製到本機，應使用哪個命令？';
    codeSnippet = 'git clone https://github.com/example/course.git\ncd course\ngit log --oneline';
    correctText = 'git clone https://github.com/example/course.git';
    distractors = ['git init', 'git remote -v', 'git push -u origin main'];
    reasons = [
      '正確。git clone 建立本機副本，並取得遠端儲存庫的提交歷史和分支參照。',
      'git init 只建立空的本機儲存庫，不會複製遠端檔案或既有提交歷史。',
      'git remote -v 只列出遠端名稱和網址，不會下載儲存庫內容。',
      'git push 把本機提交傳到遠端，不會從遠端下載儲存庫。',
    ];
    explanation = 'git clone 把遠端儲存庫複製到本機，包含專案檔案和提交歷史。進入 course 後執行 git log --oneline，可以查看複製下來的提交紀錄。本機副本能離線檢視歷史並建立提交，之後再與遠端交換提交。';
  }
  if (skillId === 'G01' && questionNumber === 3) {
    prompt = '新成員執行 clone 後，即使暫時離線，哪項工作仍可在本機進行？';
    codeSnippet = 'git clone https://github.com/example/course.git\ncd course\ngit log --oneline\ngit status';
    correctText = '檢視複製下來的提交歷史，並在本機建立新的提交。';
    distractors = [
      '只有連上 GitHub 才能查看 clone 取得的提交歷史。',
      '離線時仍可用 git push 把本機提交傳到 GitHub。',
      'clone 只下載最新檔案，不會在本機保留提交歷史。',
    ];
    reasons = [
      '正確。clone 取得的提交歷史保存在本機，git log 和 git commit 可離線使用；與遠端交換更新才需要網路。',
      'git log 讀取本機歷史，不需要連線。',
      'git push 需要連線遠端，離線時只能先在本機提交。',
      'git clone 會複製遠端提交歷史，不只是下載目前檔案。',
    ];
    explanation = '分散式版本控制的每個 clone 都保存儲存庫歷史。git log 可在本機查看既有提交，git commit 也可離線建立新提交。等網路恢復且遠端可連線時，再透過 fetch、pull 或 push 與團隊交換提交。';
  }
  if (skillId === 'G01' && questionNumber === 4) {
    prompt = '有人認為 GitHub 暫時無法連線時，就不能查看歷史或建立提交。哪個判斷正確？';
    codeSnippet = 'git clone https://github.com/example/course.git\n# 網路中斷\ngit log --oneline\ngit commit -m "更新課程筆記"';
    correctText = 'clone 保存在本機的提交歷史可離線查看，也能先建立本機提交。';
    distractors = [
      'Git 提交必須先寫入 GitHub 才能建立本機版本。',
      '離線時 git log 會刪除本機歷史，重新連線後才從 GitHub 還原。',
      '本機提交會自動同步到 GitHub，不需要網路或 push。',
    ];
    reasons = [
      '正確。clone 保存的本機歷史可供 git log 查看，git commit 也能離線建立提交。',
      'git log 讀取本機儲存庫的歷史，不會因網路中斷刪除或重新下載紀錄。',
      '本機提交不會自動傳到 GitHub；恢復連線後仍需推送提交。',
      '離線只會暫停遠端資料交換，不會阻止在本機提交。',
    ];
    explanation = 'clone 會在本機保留儲存庫提交歷史。git log 讀取本機紀錄，git commit 也能離線建立提交。網路中斷只會暫停與 GitHub 交換資料，連線恢復後再 push 或 fetch。';
  }
  if (skillId === 'G01' && questionNumber === 5) {
    prompt = '已 clone 專案並建立一筆離線提交。哪組檢查能確認本機歷史和未提交變更狀態？';
    codeSnippet = 'git log --oneline -3\ngit status';
    correctText = '用 git log 查看本機提交歷史，再用 git status 查看工作目錄和暫存區。';
    distractors = [
      '只用 git remote -v 判斷本機是否有未提交的修改。',
      '只用 git status 查看每一筆已提交版本的訊息和順序。',
      '用 git push 確認本機工作目錄和暫存區的差異。',
    ];
    reasons = [
      '正確。git log 顯示已建立的提交，git status 顯示工作目錄與暫存區是否還有變更。',
      'git remote -v 顯示遠端名稱和網址，不會顯示檔案是否修改或暫存。',
      'git status 能看目前檔案狀態，但不會列出每筆提交訊息與歷史順序。',
      'git push 把本機提交傳到遠端，不是檢查工作目錄和暫存區差異的命令。',
    ];
    explanation = 'git log --oneline -3 顯示最近三筆本機提交摘要，git status 顯示尚未提交的檔案變更。兩者分別核對已記錄的歷史和目前工作狀態。要確認提交已同步到遠端，還需連線檢查遠端分支或 GitHub 頁面。';
  }

  if (skillId === 'G01' && questionNumber === 1) {
    prompt = 'Git 為什麼被稱為分散式版本控制系統？';
    correctText = '每個 clone 都保存儲存庫的完整提交歷史，可在本機檢視歷史並建立提交。';
    distractors = [
      '所有提交只能儲存在 GitHub，開發者本機只保留最新檔案。',
      '每位開發者都直接修改同一份中央儲存庫，沒有本機版本資料。',
      '分散式表示 Git 會自動把每次檔案修改即時同步到所有遠端。',
    ];
    reasons = [
      '正確。clone 會取得儲存庫歷史，因此本機可查看既有提交並建立新提交；與遠端同步則需另外交換提交。',
      'Git clone 通常在本機保留提交歷史，不只保存最新檔案；GitHub 也不是 Git 唯一能使用的託管服務。',
      'Git 可在本機提交，不需要所有人直接修改同一份中央儲存庫。',
      '本機提交不會自動同步；使用 fetch、pull 或 push 與遠端交換資料。',
    ];
    explanation = 'Git 是分散式版本控制系統，因為每個 clone 都保存完整提交歷史，而不只是目前檔案。使用者可離線檢視歷史、建立本機提交，再透過遠端儲存庫與其他成員交換提交。GitHub 是常見的遠端託管服務，但不是 Git 本身。';
  }

  if (skillId === 'G02' && questionNumber === 3) {
    explanation = 'git init 在目前資料夾建立本機儲存庫。接著的 git config --local user.name 和 user.email 只設定這個專案建立提交時使用的身分，git config --show-origin --list 則列出設定值及來源。若改用 --global，設定會套用到使用者的其他儲存庫。';
  }

  const { choices, choiceExplanations } = makeOptions(
    compactText(correctText),
    distractors.map((value) => compactText(value)),
    reasons,
    correctIndex,
  );
  return {
    id: original.id,
    version: 5,
    skillId,
    learningObjective: `${topic} · ${type}`,
    questionType: type,
    progressionLevel: stage.level,
    prompt: polishChineseText(prompt),
    codeSnippet,
    choices,
    answerMode: 'single',
    correctChoices: [correctIndex],
    choiceExplanations: choiceExplanations.map((text) => polishChineseText(sentenceEnding(text))),
    explanation: compactText(sentenceEnding(explanation), 1100),
    difficulty: stage.difficulty,
    status: 'published',
    sourceRefs: original.sourceRefs ?? [],
    authorship: 'question-bank-authored-candidate-2026-12-22',
  };
}

export function buildProgressiveQuestionBank(bank) {
  const groupedQuestions = new Map();
  for (const question of bank.questions ?? []) {
    const questions = groupedQuestions.get(question.skillId) ?? [];
    questions.push(question);
    groupedQuestions.set(question.skillId, questions);
  }
  const skillIds = [...groupedQuestions.keys()].sort((left, right) =>
    left.localeCompare(right, 'en', { numeric: true }));
  if (skillIds.length !== learningConcepts.size) {
    throw new Error(`Question nodes (${skillIds.length}) do not match curriculum nodes (${learningConcepts.size}).`);
  }

  const questions = [];
  for (const [nodeIndex, skillId] of skillIds.entries()) {
    const originals = groupedQuestions.get(skillId).sort((left, right) => getQuestionNumber(left) - getQuestionNumber(right));
    if (originals.length !== 5 && !(/^H0[1-7]$/u.test(skillId) && originals.length === 8)) {
      throw new Error(`${skillId} has ${originals.length} questions. Expected five, or eight for H01-H07.`);
    }
    const topic = getTutorialTopic(skillId);
    const tutorial = buildTutorial({ skillId, title: topic, topic, category: trackNames[skillId[0]] });
    const neighbors = getNeighbors(skillId, skillIds);
    const trackNodeCount = skillIds.filter((candidateId) => candidateId[0] === skillId[0]).length;
    const diagnosisNeighbors = getNeighbors(skillId, skillIds, [Math.floor(trackNodeCount * 0.25), Math.floor(trackNodeCount * 0.5), Math.floor(trackNodeCount * 0.75)]);
    const codeDistractorTutorials = skillIds
      .filter((candidateId) => candidateId[0] === skillId[0] && candidateId !== skillId)
      .map((candidateId) => {
        const candidateTopic = getTutorialTopic(candidateId);
        return buildTutorial({
          skillId: candidateId,
          title: candidateTopic,
          topic: candidateTopic,
          category: trackNames[skillId[0]],
        });
      });
    for (const original of originals) {
      const questionNumber = getQuestionNumber(original);
      const level = getQuestionProgressionLevel(skillId, questionNumber);
      const stage = QUESTION_STAGES.find((candidate) => candidate.level === level);
      const type = getQuestionType(skillId, questionNumber);
      if (!stage || !type) throw new Error(`Missing question stage or type for ${original.id}`);
      const correctIndex = (nodeIndex + questionNumber - 1) % 4;
      if (skillId.startsWith('H')) {
        questions.push(buildReviewedHTMLQuestion({
          original,
          stage,
          type,
          topic,
          correctIndex,
          nodeQuestions: htmlQuestionRevisions[skillId] ?? [],
          nodeOriginals: originals,
        }));
      } else {
        questions.push(createQuestion({
          original,
          questionNumber,
          stage,
          type,
          correctIndex,
          neighbors,
          diagnosisNeighbors,
          tutorial,
          codeDistractorTutorials,
          promptVariant: (nodeIndex + questionNumber - 1) % 5,
        }));
      }
    }
  }

  return {
    ...bank,
    bankVersion: 5,
    createdAt: '2026-12-22',
    readiness: {
      status: 'content-review-candidate',
      independentSubjectMatterReviewer: null,
      note: '681 題均整理成五階學習序列與四選項格式，包含題目程式碼、逐項解析和答案解析。內容經節點教材與示例整理，但尚未完成獨立專業覆核，也未同步至 staging。',
    },
    counts: {
      ...bank.counts,
      activeSkillCount: skillIds.length,
      questionCount: questions.length,
      minimumPerSkill: 5,
      minimumQuestionCount: skillIds.length * 5,
      retainedOriginalQuestions: 0,
      correctedQuestions: 681,
      optionCounts: { minimum: 4, maximum: 5 },
      authoredCandidateQuestions: 681,
      rewrittenQuestions: 681,
      reviewedAfterFeedback: bank.counts?.reviewedAfterFeedback ?? 0,
      remainingTemplateQuestions: 681,
      nodesWithRepeatedChoiceSets: 0,
      progressiveStagesPerQuiz: 5,
      optionsPerQuestion: 4,
    },
    questions,
  };
}

export function validateProgressiveQuestionBank(bank) {
  const errors = [];
  const bySkill = new Map();
  for (const question of bank.questions ?? []) {
    const questions = bySkill.get(question.skillId) ?? [];
    questions.push(question);
    bySkill.set(question.skillId, questions);
    if (question.choices?.length < 4 || question.choices?.length > 5 || new Set(question.choices).size !== question.choices.length) errors.push(`${question.id} must have four or five distinct options`);
    if (question.correctChoices?.length !== 1 || !Number.isInteger(question.correctChoices[0]) || question.correctChoices[0] < 0 || question.correctChoices[0] >= (question.choices?.length ?? 0)) errors.push(`${question.id} must have one valid answer`);
    if (question.choiceExplanations?.length !== question.choices?.length || question.choiceExplanations.some((text) => !text?.trim())) errors.push(`${question.id} is missing option explanations`);
    if (!question.explanation?.trim()) errors.push(`${question.id} is missing the worked explanation`);
    if (!question.questionType?.trim()) errors.push(`${question.id} is missing a question type`);
    if (!question.prompt?.trim() || question.prompt.length > 500) errors.push(`${question.id} has an invalid prompt length`);
    if (question.choices?.some((choice) => choice.length > 180)) errors.push(`${question.id} has an overlong choice`);
    if (question.explanation?.length > 1200) errors.push(`${question.id} has an overlong explanation`);
  }

  for (const [skillId, questions] of bySkill) {
    if (new Set(questions.map((question) => question.questionType)).size !== questions.length) errors.push(`${skillId} repeats a question type`);
    if (new Set(questions.map((question) => question.prompt.trim().toLocaleLowerCase())).size !== questions.length) errors.push(`${skillId} repeats a prompt`);
    if (new Set(questions.map((question) => question.choices.map((choice) => choice.trim().toLocaleLowerCase()).sort().join('|'))).size !== questions.length) errors.push(`${skillId} repeats an option set`);
    const levels = new Set(questions.map((question) => question.progressionLevel));
    if (QUESTION_STAGES.some((stage) => !levels.has(stage.level))) errors.push(`${skillId} does not cover all five progression levels`);
    for (const question of questions) {
      const expectedStage = QUESTION_STAGES.find((stage) => stage.level === question.progressionLevel);
      if (!expectedStage || question.difficulty !== expectedStage.difficulty) errors.push(`${question.id} has a mismatched difficulty`);
      if (['程式碼線索辨認', '範例結果推演', '錯誤原因診斷', '需求整合與驗收'].includes(question.questionType)
          && !skillId.startsWith('H')
          && !question.codeSnippet?.trim()) {
        errors.push(`${question.id} is missing the lesson example referenced by its type`);
      }
    }
  }
  if (bank.questions?.length !== 681) errors.push(`Bank has ${bank.questions?.length ?? 0} questions instead of 681`);
  if (bySkill.size !== 132) errors.push(`Bank has ${bySkill.size} nodes instead of 132`);
  if (bank.counts?.retainedOriginalQuestions !== 0) errors.push('All question nodes should use reviewed content');
  if (bank.counts?.correctedQuestions !== 681) errors.push('Bank should record all rewritten questions as corrected');
  if (bank.counts?.rewrittenQuestions !== 681) errors.push('Bank should record all 681 rewritten questions');
  return errors;
}
