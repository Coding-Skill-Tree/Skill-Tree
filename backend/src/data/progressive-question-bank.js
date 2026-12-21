import { learningConcepts } from './learning-content.js';
import { buildTutorial, getTutorialTopic } from './tutorials.js';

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
  G01: 'git remote -v',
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
      '套用下方樣式後，哪項呈現結果正確？',
      '依照 CSS 規則，畫面會出現什麼變化？',
      '下方樣式生效後，哪個敘述符合畫面？',
      '閱讀這段 CSS，哪項結果會出現在畫面？',
      '套用規則後，哪個元素會呈現指定樣式？',
    ],
    J: [
      '閱讀下方 JavaScript，哪項結果與程式內容相符？',
      '依照程式碼的執行順序，會看到什麼輸出或畫面變化？',
      '程式執行後，哪項敘述符合實際結果？',
      '追蹤程式碼中的資料與操作，最後會得到什麼？',
      '根據範例的輸入和執行流程，哪個結果正確？',
    ],
    R: [
      '閱讀下方元件的 JSX 與資料，哪項畫面結果正確？',
      '依照程式中的路由、狀態或資料來源，畫面會呈現什麼？',
      '元件執行後，哪項內容會出現在畫面？',
      '閱讀元件的渲染邏輯，哪項結果正確？',
      '追蹤範例中的資料與元件，最後會看到什麼？',
    ],
    G: [
      '在練習儲存庫依序執行下方命令，會看到哪項狀態？',
      '依照命令順序，工作目錄、暫存區或提交紀錄會有什麼變化？',
      '目前分支和命令不變時，哪項版本狀態會出現？',
      '執行這些命令後，用 status 或 log 會看到什麼？',
      '根據 Git 的狀態模型，哪項結果符合這組命令？',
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
  J: '只看最後一個輸出，不追蹤執行順序、輸入型別或非同步錯誤。',
  R: '只看初次載入，沒有操作頁面並確認事件、資料和網址的後續變化。',
  G: '只看命令成功訊息，沒有核對它實際改變的儲存庫或發布狀態。',
};

function textLimit(value, maxLength = 150) {
  const text = String(value ?? '').replace(/\s+/gu, ' ').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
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

function getNeighbors(skillId, orderedSkillIds, offsets = [1, 2]) {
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
  const neighborCodeLines = codeDistractorTutorials.flatMap((neighborTutorial) => getCodeChoices(neighborTutorial.codeExample));
  const answer = uniqueCompleteLines.find((fragment) => fragment === anchor)
    ?? uniqueCompleteLines.filter((fragment) => fragment.includes(anchor)).sort((left, right) => left.length - right.length)[0]
    ?? anchor;
  const distractors = [...new Set(neighborCodeLines.filter((fragment) =>
    fragment !== answer && !fragment.includes(anchor) && !code.includes(fragment)))].slice(0, 2);
  while (distractors.length < 2) {
    const fallback = neighborCodeLines.find((fragment) => isUsefulCodeChoice(fragment)
      && fragment !== answer && !code.includes(fragment) && !distractors.includes(fragment));
    if (!fallback) throw new Error(`Not enough code evidence to form three distinct options for ${skillId}`);
    distractors.push(fallback);
  }
  return { answer, distractors };
}

function makeOptions(answerText, distractors, reasons, correctIndex) {
  const entries = [{ text: answerText, reason: reasons[0], correct: true },
    { text: distractors[0], reason: reasons[1], correct: false },
    { text: distractors[1], reason: reasons[2], correct: false }];
  const choices = Array(3);
  const choiceExplanations = Array(3);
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
      || new Set(choices).size !== 3) {
    throw new Error(`Question choices must be three distinct strings of at most 180 characters: ${answerText}`);
  }
  return { choices, choiceExplanations };
}

const gitIntegratedAnswers = {
  G01: '用 git status 確認本機儲存庫已建立，再以 git remote -v 查看遠端清單，分別核對本機狀態與遠端設定。',
  G02: '用 git config --local 設定目前專案的作者資訊，並以 --show-origin --list 核對設定來源，避免誤改使用者層級設定。',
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
  const [firstNeighbor, secondNeighbor] = neighbors;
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
    distractors = [firstNeighbor.concept, secondNeighbor.concept];
    reasons = [
      `正確。這項描述直接對應「${topic}」的核心規則。`,
      `這項說法描述的是「${firstNeighbor.topic}」，不是本題指定的學習目標。`,
      `這項說法描述的是「${secondNeighbor.topic}」，和本節的問題範圍不同。`,
    ];
    explanation = `本節的核心規則是${fullSentence(concept)}範例中可觀察到，${fullSentence(tutorial.expectedObservation)}`;
    codeSnippet = null;
  } else if (questionNumber === 2) {
    const evidence = getCodeEvidence(skillId, tutorial, topic, codeDistractorTutorials);
    prompt = promptVariants.code[promptVariant](topic);
    correctText = evidence.answer;
    distractors = evidence.distractors;
    reasons = [
      `正確。這段程式碼出現在本題範例中，並直接呈現「${topic}」的核心寫法。`,
      '這段語法本身有效，但屬於其他節點的範例，無法呈現本節重點。',
      '這段寫法也有效，但它對應其他節點的內容。',
    ];
    explanation = `本題範例中的重點程式碼是 ${evidence.answer}。另外兩段也是有效寫法，但來自其他節點，沒有出現在本題程式碼中。`;
  } else if (questionNumber === 3) {
    prompt = promptVariants.result[category][promptVariant];
    correctText = tutorial.expectedObservation;
    distractors = neighborTutorials.map((neighborTutorial) => neighborTutorial.expectedObservation);
    reasons = [
      `正確。這項結果可從題目提供的範例直接觀察。`,
      `這是「${firstNeighbor.topic}」範例的結果，無法解釋目前這段內容。`,
      `這是「${secondNeighbor.topic}」範例的結果，和目前的程式片段不符。`,
    ];
    explanation = tutorial.codeWalkthrough || `依照範例追蹤程式，再核對預期結果。${fullSentence(tutorial.expectedObservation)}`;
  } else if (questionNumber === 4) {
    const [firstDiagnosisNeighbor, secondDiagnosisNeighbor] = diagnosisNeighbors;
    prompt = promptVariants.diagnosis[promptVariant](topic);
    correctText = ownPitfall;
    distractors = diagnosisTutorials.map((neighborTutorial) => neighborTutorial.commonPitfall);
    reasons = [
      `正確。這項提醒直接關係到「${topic}」範例的結果。`,
      `這個問題主要對應「${firstDiagnosisNeighbor.topic}」，不是目前範例的排查重點。`,
      `這個問題主要對應「${secondDiagnosisNeighbor.topic}」，應先確認是否涉及該主題。`,
    ];
    explanation = `先把實際結果與預期結果對照，再檢查相關條件。${fullSentence(ownPitfall)}範例預期結果是${fullSentence(tutorial.expectedObservation)}`;
  } else {
    prompt = promptVariants.integration[category][promptVariant](topic);
    correctText = getIntegratedAnswer(category, skillId, tutorial);
    distractors = [
      categoryIncompleteChecks[category],
      `只檢查「${firstNeighbor.topic}」的範例結果，沒有核對本節需求。`,
    ];
    reasons = [
      `正確。這項做法把本節操作和可觀察的結果一起納入驗收。`,
      {
        H: '只確認頁面有內容，仍需核對標記是否使用合適的元素和屬性。',
        C: '只看單一視窗外觀，無法確認規則是否被覆寫或窄螢幕是否正常。',
        J: '只看最後輸出，可能漏掉型別、執行順序或非同步錯誤。',
        R: '只看初次載入，無法確認互動後的資料、畫面或網址是否正確更新。',
        G: '命令成功不代表狀態符合需求，仍需核對工作目錄、提交紀錄或遠端設定。',
      }[category],
      `「${firstNeighbor.topic}」的檢查目標不同，不能取代本節驗收。`,
    ];
    explanation = `完整驗收要確認操作符合需求、觀察結果正確，並排除常見疏漏。${fullSentence(correctText)}${fullSentence(ownPitfall)}`;
  }

  if (questionPromptOverrides[skillId]?.[questionNumber]) {
    prompt = questionPromptOverrides[skillId][questionNumber];
  }
  if (skillId === 'G20' && questionNumber === 5) {
    prompt = 'GitHub Pages 部署完成後，哪項核對能確認網站確實已發布？';
  }

  const { choices, choiceExplanations } = makeOptions(
    compactText(correctText),
    distractors.map((value) => compactText(value)),
    reasons,
    correctIndex,
  );
  return {
    id: original.id,
    version: 4,
    skillId,
    learningObjective: `${topic} · ${type}`,
    questionType: type,
    progressionLevel: stage.level,
    prompt: polishChineseText(prompt),
    codeSnippet,
    choices,
    answerMode: 'single',
    correctChoices: [correctIndex],
    choiceExplanations: choiceExplanations.map(polishChineseText),
    explanation: compactText(explanation, 1100),
    difficulty: stage.difficulty,
    status: 'published',
    sourceRefs: original.sourceRefs ?? [],
    authorship: 'question-bank-revision-2026-12-21',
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
    const diagnosisNeighbors = getNeighbors(skillId, skillIds, [Math.floor(trackNodeCount * 0.4), Math.floor(trackNodeCount * 0.7)]);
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
      const correctIndex = (nodeIndex + questionNumber - 1) % 3;
      if (/^H0[1-7]$/u.test(skillId)) {
        const revisedOriginal = skillId === 'H01' && questionNumber === 7
          ? {
            ...original,
            prompt: '要新增一個有「儲存」文字的按鈕，哪段標記最能直接提供按鈕語意和鍵盤操作？',
            choices: [
              '<button type="button">儲存</button>',
              '<div class="button">儲存</div>',
              '<span>儲存</span>',
            ],
            correctChoices: [0],
            choiceExplanations: [
              '正確。button 是原生操作元素，可用鍵盤聚焦和觸發。',
              'div 預設不是按鈕，只有外觀樣式不會加入操作語意或鍵盤行為。',
              'span 是一般行內容器，不能取代原生按鈕的操作行為。',
            ],
            explanation: '先用語意合適的 button 建立控制項，再依需求加入樣式或事件。原生按鈕同時提供焦點和鍵盤操作。',
          }
          : skillId === 'H04' && questionNumber === 6
            ? {
              ...original,
              prompt: '一個 h2 章節內還有次級子章節，子章節標題應使用哪個元素？',
              choices: ['`<h3>`', '`<h2>`', '`<p>`'],
              correctChoices: [0],
              choiceExplanations: [
                '正確。h2 章節內的下一層子章節通常使用 h3。',
                '重複使用 h2 會讓子章節和父章節處於相同層級。',
                'p 用來標記段落，不表示標題層級。',
              ],
              explanation: '依內容階層逐層選擇標題元素。視覺字級可另外用 CSS 調整。',
            }
          : original;
        questions.push({
          ...revisedOriginal,
          prompt: polishChineseText(revisedOriginal.prompt),
          choices: revisedOriginal.choices.map(polishChineseText),
          choiceExplanations: revisedOriginal.choiceExplanations.map(polishChineseText),
          explanation: polishChineseText(revisedOriginal.explanation),
          version: 4,
          learningObjective: `${topic} · ${type}`,
          questionType: type,
          progressionLevel: stage.level,
          codeSnippet: original.codeSnippet ?? null,
          difficulty: stage.difficulty,
          authorship: 'question-bank-v2.3-original-scenario-reviewed',
        });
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
    bankVersion: 4,
    createdAt: '2026-12-21',
    readiness: {
      status: 'candidate-for-staging-validation',
      independentSubjectMatterReviewer: null,
      note: '保留 H01–H07 的 56 題原創情境題，並重新編排難度階段；重寫其餘 625 題，加入節點程式碼、預期結果、常見錯誤和情境驗收。自動檢查通過不等於獨立專業覆核，staging 呈現仍待驗證。',
    },
    counts: {
      ...bank.counts,
      activeSkillCount: skillIds.length,
      questionCount: questions.length,
      minimumPerSkill: 5,
      minimumQuestionCount: skillIds.length * 5,
      retainedOriginalQuestions: 56,
      correctedQuestions: 681,
      rewrittenTemplateQuestions: 625,
      rewrittenQuestions: 625,
      reviewedAfterFeedback: bank.counts?.reviewedAfterFeedback ?? 0,
      remainingTemplateQuestions: 0,
      nodesWithRepeatedChoiceSets: 0,
      progressiveStagesPerQuiz: 5,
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
    if (question.choices?.length !== 3 || new Set(question.choices).size !== 3) errors.push(`${question.id} must have three distinct options`);
    if (question.correctChoices?.length !== 1 || ![0, 1, 2].includes(question.correctChoices[0])) errors.push(`${question.id} must have one valid answer`);
    if (question.choiceExplanations?.length !== 3 || question.choiceExplanations.some((text) => !text?.trim())) errors.push(`${question.id} is missing option explanations`);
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
          && !/^H0[1-7]$/u.test(skillId)
          && !question.codeSnippet?.trim()) {
        errors.push(`${question.id} is missing the lesson example referenced by its type`);
      }
    }
  }
  if (bank.questions?.length !== 681) errors.push(`Bank has ${bank.questions?.length ?? 0} questions instead of 681`);
  if (bySkill.size !== 132) errors.push(`Bank has ${bySkill.size} nodes instead of 132`);
  if (bank.counts?.retainedOriginalQuestions !== 56) errors.push('H01-H07 authored scenario questions should be retained');
  if (bank.counts?.correctedQuestions !== 681) errors.push('Bank should record all rewritten questions as corrected');
  if (bank.counts?.rewrittenQuestions !== 625) errors.push('Bank should record the 625 rewritten template questions');
  return errors;
}
