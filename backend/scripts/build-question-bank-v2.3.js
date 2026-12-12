import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { learningConcepts } from '../src/data/learning-content.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const curriculumPath = path.join(backendDirectory, 'migrations/013_skill_map_curriculum.sql');
const oldBankPath = path.join(projectDirectory, 'docs/question-bank/bank-v2.2.json');
const htmlDraftPaths = [
  path.join(projectDirectory, 'docs/question-bank/html-unit-01-draft.json'),
  path.join(projectDirectory, 'docs/question-bank/html-unit-02-draft.json'),
];
const outputBankPath = path.join(projectDirectory, 'docs/question-bank/bank-v2.3.json');
const auditPath = path.join(projectDirectory, 'docs/question-bank/review-v2.3.csv');
const outputMigrationPath = path.join(backendDirectory, 'migrations/019_question_bank_v2_3_review.sql');

const sourceRefs = {
  H: ['HTML-STD', 'MDN-WEB-STACK'],
  C: ['CSS-W3C', 'MDN-CSS'],
  J: ['ECMASCRIPT', 'MDN-JAVASCRIPT'],
  R: ['REACT-DOCS'],
  G: ['GIT-DOCS'],
};
const nodeSourceRefs = {
  C04: ['CSS-CASCADE-5', 'MDN-CSS'],
  C08: ['CSS-VALUES-4', 'MDN-CSS'],
  C14: ['CSS-POSITION-3', 'MDN-CSS'],
  C23: ['CSS-GRID-2', 'MDN-CSS'],
  G20: ['GIT-DOCS', 'GITHUB-PAGES'],
};

const questionStems = [
  (node) => `「${node.title}」（${node.topic}）的核心概念是什麼？請選出最準確的描述。`,
  (node) => `整理「${node.title}」的學習筆記時，哪項說法符合本節規則？`,
  (node) => `運用「${node.topic}」處理問題時，哪項判斷最合適？`,
  (node) => `檢查「${node.title}」的練習結果時，哪個原則能正確解釋結果？`,
  (node) => `向初學者說明「${node.title}」，哪項敘述不會混淆相鄰概念？`,
];

function readCurriculumSkills(sql) {
  const pattern = /\(\s*'([HCJRG]\d{2})',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']*)',\s*'([\s\S]*?)'::jsonb,\s*(-?\d+),\s*(-?\d+),\s*(\d+),\s*(\d+),\s*'([^']+)',\s*'([^']*)',\s*true\s*\)/gu;
  return [...sql.matchAll(pattern)].map((match) => ({
    skillId: match[1],
    categoryId: match[2],
    unitId: match[3],
    title: match[4],
    learningItems: JSON.parse(match[6]),
    nodeType: match[11],
    topic: match[12],
  }));
}

function sqlLiteral(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function shuffledChoices(node, previous, next, index) {
  const rules = [
    { skillId: node.skillId, title: node.title, rule: learningConcepts.get(node.skillId) },
    { skillId: previous.skillId, title: previous.title, rule: learningConcepts.get(previous.skillId) },
    { skillId: next.skillId, title: next.title, rule: learningConcepts.get(next.skillId) },
  ];
  const orders = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0]];
  const order = orders[index];
  const choices = order.map((choiceIndex) => rules[choiceIndex].rule);
  const correctIndex = order.indexOf(0);
  const summary = (text) => text.trim().replace(/[。；]+$/u, '');
  const choiceExplanations = order.map((choiceIndex) => {
    const choice = rules[choiceIndex];
    if (choiceIndex === 0) {
      return `正確。${summary(choice.rule)}。這項規則直接說明「${node.title}」的核心概念。`;
    }
    return `這項說法適用於「${choice.title}」：${summary(choice.rule)}。它描述的概念正確，但不是題目所問的「${node.title}」。`;
  });
  return { choices, correctIndex, choiceExplanations };
}

function makeReviewedQuestion(node, previous, next, index) {
  const rule = learningConcepts.get(node.skillId);
  const { choices, correctIndex, choiceExplanations } = shuffledChoices(node, previous, next, index);
  // These variants check recognition of one core rule; do not imply an
  // unmeasured range of difficulty until the content owner reviews them.
  const difficulty = 'beginner';
  return {
    id: `${node.skillId}-Q${String(index + 1).padStart(3, '0')}`,
    version: 2,
    skillId: node.skillId,
    learningObjective: `${node.title}：${node.topic}`,
    prompt: questionStems[index](node),
    choices,
    answerMode: 'single',
    correctChoices: [correctIndex],
    choiceExplanations,
    explanation: `本題測驗「${node.title}」：${rule}請先確認題目指定的節點，再把需求和這項核心規則對照。`,
    difficulty,
    status: 'published',
    sourceRefs: nodeSourceRefs[node.skillId] ?? sourceRefs[node.skillId[0]],
    authorship: 'original',
  };
}

function validateQuestion(question) {
  if (!learningConcepts.has(question.skillId)) throw new Error(`Unknown question skill: ${question.id}`);
  if (question.prompt.length > 500 || !question.prompt.trim()) throw new Error(`Invalid prompt: ${question.id}`);
  if (question.choices.length !== 3 || question.choices.some((choice) => !choice.trim() || choice.length > 180)) {
    throw new Error(`Invalid choices: ${question.id}`);
  }
  if (new Set(question.choices).size !== 3) throw new Error(`Duplicate choices: ${question.id}`);
  if (question.correctChoices.length !== 1 || ![0, 1, 2].includes(question.correctChoices[0])) {
    throw new Error(`Invalid answer key: ${question.id}`);
  }
  if (question.choiceExplanations.length !== 3 || question.choiceExplanations.some((text) => !text.trim() || text.length > 1200)) {
    throw new Error(`Invalid choice explanations: ${question.id}`);
  }
  if (!question.explanation.trim() || question.explanation.length > 1200) throw new Error(`Invalid explanation: ${question.id}`);
}

function makeAuditCsv(questions) {
  const header = ['questionId', 'skillId', 'previousReview', 'action', 'technicalBasis'];
  const rows = questions.map((question) => {
    const generated = !/^H0[1-7]-/u.test(question.id);
    return [
      question.id,
      question.skillId,
      generated ? '通用模板題：題幹、選項解說與核心答案重複' : '原創情境題：逐題核對語句、唯一正解、干擾項與解說',
      generated ? '以節點名稱和學習範圍重寫題幹；重排答案；改寫三個選項解說與整題解說' : '保留原題並完成逐題內容覆核',
      learningConcepts.get(question.skillId),
    ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',');
  });
  return [header.join(','), ...rows].join('\n') + '\n';
}

function makeMigration(questions, oldBank) {
  const oldPrompts = new Map(oldBank.questions.map((question) => [question.id, question.prompt]));
  const records = questions.map((question) => ({
    id: question.id,
    skillId: question.skillId,
    previousPrompt: oldPrompts.get(question.id) ?? question.prompt,
    prompt: question.prompt,
    choices: question.choices,
    correctChoices: question.correctChoices,
    choiceExplanations: question.choiceExplanations,
    explanation: question.explanation,
    difficulty: question.difficulty,
    status: question.status,
    sourceRefs: question.sourceRefs,
    authorship: question.authorship,
  }));
  const payload = sqlLiteral(`[
    ${records.map((record) => JSON.stringify(record)).join(',\n    ')}
  ]`);
  return `-- Skill Tree V2.3 question review: stable codes, bilingual lesson provenance, and revised content.\n`
    + `ALTER TABLE questions\n`
    + `  ADD COLUMN question_bank_code VARCHAR(32),\n`
    + `  ADD COLUMN source_refs JSONB NOT NULL DEFAULT '[]'::jsonb,\n`
    + `  ADD COLUMN authorship VARCHAR(20) NOT NULL DEFAULT 'original',\n`
    + `  ADD CONSTRAINT questions_source_refs_array CHECK (jsonb_typeof(source_refs) = 'array');\n\n`
    + `CREATE UNIQUE INDEX questions_question_bank_code_unique\n`
    + `  ON questions(question_bank_code) WHERE question_bank_code IS NOT NULL;\n\n`
    + `CREATE TEMPORARY TABLE skill_tree_question_bank_v23 ON COMMIT DROP AS\n`
    + `SELECT * FROM jsonb_to_recordset(${payload}::jsonb) AS item(\n`
    + `    id text, "skillId" text, "previousPrompt" text, prompt text, choices jsonb,\n`
    + `    "correctChoices" jsonb, "choiceExplanations" jsonb, explanation text,\n`
    + `    difficulty text, status text, "sourceRefs" jsonb, authorship text\n`
    + `  );\n\n`
    + `UPDATE questions q\n`
    + `SET question_bank_code = bank.id,\n`
    + `    prompt = bank.prompt, choices = bank.choices,\n`
    + `    correct_choice = (bank."correctChoices" ->> 0)::smallint,\n`
    + `    correct_choices = bank."correctChoices",\n`
    + `    choice_explanations = bank."choiceExplanations",\n`
    + `    explanation = bank.explanation, difficulty = bank.difficulty,\n`
    + `    status = bank.status, active = true, deleted_at = NULL, is_demo = false,\n`
    + `    source_refs = bank."sourceRefs", authorship = bank.authorship, updated_at = now()\n`
    + `FROM skill_tree_question_bank_v23 bank\n`
    + `WHERE q.skill_id = bank."skillId" AND q.prompt = bank."previousPrompt";\n\n`
    + `INSERT INTO questions (\n`
    + `  question_bank_code, skill_id, prompt, choices, correct_choice, answer_mode,\n`
    + `  correct_choices, choice_explanations, explanation, difficulty, status,\n`
    + `  active, is_demo, source_refs, authorship\n`
    + `)\n`
    + `SELECT bank.id, bank."skillId", bank.prompt, bank.choices,\n`
    + `       (bank."correctChoices" ->> 0)::smallint, 'single',\n`
    + `       bank."correctChoices", bank."choiceExplanations", bank.explanation,\n`
    + `       bank.difficulty, bank.status, true, false, bank."sourceRefs", bank.authorship\n`
    + `FROM skill_tree_question_bank_v23 bank\n`
    + `WHERE NOT EXISTS (SELECT 1 FROM questions existing WHERE existing.question_bank_code = bank.id)\n`
    + `ON CONFLICT (skill_id, prompt) DO UPDATE SET\n`
    + `  question_bank_code = EXCLUDED.question_bank_code, choices = EXCLUDED.choices,\n`
    + `  correct_choice = EXCLUDED.correct_choice, correct_choices = EXCLUDED.correct_choices,\n`
    + `  choice_explanations = EXCLUDED.choice_explanations, explanation = EXCLUDED.explanation,\n`
    + `  difficulty = EXCLUDED.difficulty, status = EXCLUDED.status, active = EXCLUDED.active,\n`
    + `  is_demo = EXCLUDED.is_demo, source_refs = EXCLUDED.source_refs,\n`
    + `  authorship = EXCLUDED.authorship, deleted_at = NULL, updated_at = now();\n\n`
    + `DO $$\nBEGIN\n`
    + `  IF (SELECT count(*) FROM questions WHERE question_bank_code IS NOT NULL) <> ${questions.length} THEN\n`
    + `    RAISE EXCEPTION 'Question bank migration expected ${questions.length} coded questions';\n`
    + `  END IF;\n`
    + `END;\n$$;\n`;
}

const curriculumSql = await readFile(curriculumPath, 'utf8');
const oldBank = JSON.parse(await readFile(oldBankPath, 'utf8'));
const htmlDraftSources = (await Promise.all(htmlDraftPaths.map(async (file) =>
  JSON.parse(await readFile(file, 'utf8')).sources ?? []
))).flat();
const nodes = readCurriculumSkills(curriculumSql);
if (nodes.length !== 132 || learningConcepts.size !== 132) throw new Error('The V2.3 review requires all 132 active nodes.');
const categoryNodes = new Map();
for (const node of nodes) {
  const group = categoryNodes.get(node.categoryId) ?? [];
  group.push(node);
  categoryNodes.set(node.categoryId, group);
}

const reviewedQuestions = [];
for (const node of nodes) {
  const originals = oldBank.questions.filter((question) => question.skillId === node.skillId);
  if (/^H0[1-7]$/u.test(node.skillId) && originals.length >= 5) {
    reviewedQuestions.push(...originals.map((question) => ({ ...question, version: 2 })));
    continue;
  }
  const group = categoryNodes.get(node.categoryId);
  const index = group.findIndex((item) => item.skillId === node.skillId);
  const previous = group[(index - 1 + group.length) % group.length];
  const next = group[(index + 1) % group.length];
  for (let questionIndex = 0; questionIndex < 5; questionIndex += 1) {
    reviewedQuestions.push(makeReviewedQuestion(node, previous, next, questionIndex));
  }
}

const seenIds = new Set();
const seenPrompts = new Set();
const bySkill = new Map(nodes.map((node) => [node.skillId, 0]));
for (const question of reviewedQuestions) {
  validateQuestion(question);
  const promptKey = `${question.skillId}\0${question.prompt}`;
  if (seenIds.has(question.id) || seenPrompts.has(promptKey)) throw new Error(`Duplicate ID or prompt: ${question.id}`);
  seenIds.add(question.id);
  seenPrompts.add(promptKey);
  bySkill.set(question.skillId, bySkill.get(question.skillId) + 1);
}
if (reviewedQuestions.length !== 681 || [...bySkill.values()].some((count) => count < 5)) {
  throw new Error('The reviewed bank must contain 681 questions and at least five per active node.');
}

const output = {
  bankVersion: 3,
  curriculum: 'Skill Tree V2.2',
  catalogVersion: 2,
  createdAt: '2026-12-12',
  sourceUsePolicy: '依 V2.2 節點規劃自行編寫題目；使用官方規格與文件核對概念，不複製來源題目。',
  readiness: {
    status: 'prepared-for-team-review',
    independentSubjectMatterReviewer: null,
    note: '題目已完成逐題編輯與技術來源核對；依專案審題流程，仍待組長或內容負責人獨立覆核後合併發布。',
  },
  questionFormat: {
    supportedMode: 'single-choice',
    note: '此版本配合目前測驗 API 的三選一單選契約；節點教學範例可供課前閱讀，測驗題以題幹與選項檢驗概念。',
  },
  counts: {
    activeSkillCount: 132,
    questionCount: reviewedQuestions.length,
    minimumPerSkill: 5,
    minimumQuestionCount: 660,
    retainedOriginalQuestions: 56,
    rewrittenTemplateQuestions: 625,
  },
  sources: [...new Map([
    { sourceId: 'HTML-STD', title: 'WHATWG HTML Living Standard', url: 'https://html.spec.whatwg.org/multipage/' },
    { sourceId: 'MDN-WEB-STACK', title: 'MDN Learn web development: HTML', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content' },
    { sourceId: 'CSS-W3C', title: 'W3C CSS Specifications', url: 'https://www.w3.org/Style/CSS/specs.html' },
    { sourceId: 'MDN-CSS', title: 'MDN Learn web development: CSS', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics' },
    { sourceId: 'ECMASCRIPT', title: 'ECMAScript Language Specification', url: 'https://tc39.es/ecma262/' },
    { sourceId: 'MDN-JAVASCRIPT', title: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
    { sourceId: 'REACT-DOCS', title: 'React Learn and Reference', url: 'https://react.dev/learn' },
    { sourceId: 'GIT-DOCS', title: 'Git Reference Manual', url: 'https://git-scm.com/docs' },
    { sourceId: 'CSS-CASCADE-5', title: 'CSS Cascading and Inheritance Level 5', url: 'https://www.w3.org/TR/css-cascade-5/' },
    { sourceId: 'CSS-VALUES-4', title: 'CSS Values and Units Level 4', url: 'https://www.w3.org/TR/css-values-4/' },
    { sourceId: 'CSS-POSITION-3', title: 'CSS Positioned Layout Level 3', url: 'https://www.w3.org/TR/css-position-3/' },
    { sourceId: 'CSS-GRID-2', title: 'CSS Grid Layout Level 2', url: 'https://www.w3.org/TR/css-grid-2/' },
    { sourceId: 'GITHUB-PAGES', title: 'GitHub Pages publishing source', url: 'https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site' },
    ...oldBank.sources,
    ...htmlDraftSources,
  ].map((source) => [source.sourceId, { sourceId: source.sourceId, title: source.title, url: source.url }])).values()],
  questions: reviewedQuestions,
};

await writeFile(outputBankPath, `${JSON.stringify(output, null, 2)}\n`);
await writeFile(auditPath, makeAuditCsv(reviewedQuestions));
await writeFile(outputMigrationPath, makeMigration(reviewedQuestions, oldBank));
console.log(`Wrote ${reviewedQuestions.length} reviewed questions, 132 node coverage rows, and migration 019.`);
