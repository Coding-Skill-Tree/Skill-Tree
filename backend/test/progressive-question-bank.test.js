import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { validateProgressiveQuestionBank } from '../src/data/progressive-question-bank.js';
import { nodeTeachingPitfalls } from '../src/data/tutorial-node-pitfalls.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const sourceBank = JSON.parse(await readFile(path.join(projectDirectory, 'docs/question-bank/bank-v2.3.json'), 'utf8'));
const bank = JSON.parse(await readFile(path.join(projectDirectory, 'docs/question-bank/bank-v2.5.json'), 'utf8'));

test('V2.5 assigns five progressive stages and four explained options to the authored candidate bank', () => {
  assert.equal(bank.bankVersion, 5);
  assert.equal(bank.questions.length, 681);
  assert.equal(bank.counts.activeSkillCount, 132);
  assert.equal(bank.counts.retainedOriginalQuestions, 0);
  assert.equal(bank.counts.authoredCandidateQuestions, 681);
  assert.equal(bank.counts.remainingTemplateQuestions, 681);
  assert.equal(bank.counts.rewrittenQuestions, 681);
  assert.equal(bank.counts.correctedQuestions, 681);
  assert.deepEqual(
    bank.questions.map((question) => question.id).sort(),
    sourceBank.questions.map((question) => question.id).sort(),
    'all source question identifiers remain available',
  );
  assert.equal(Object.keys(nodeTeachingPitfalls).length, 132, 'every node has an individual diagnostic reminder');
  assert.ok(bank.questions.every((question) => question.choices.length >= 4 && question.choiceExplanations.length === question.choices.length));
  const headingQuestions = ['H04-Q001', 'H04-Q006'].map((id) => bank.questions.find((question) => question.id === id));
  assert.deepEqual(headingQuestions.map((question) => question.choices[question.correctChoices[0]]), ['`<h2>`', '`<h3>`']);
});

test('every skill has distinct question types and option sets across five ascending stages', () => {
  assert.deepEqual(validateProgressiveQuestionBank(bank), []);
  const bySkill = new Map();
  for (const question of bank.questions) {
    const questions = bySkill.get(question.skillId) ?? [];
    questions.push(question);
    bySkill.set(question.skillId, questions);
  }

  assert.equal(bySkill.size, 132);
  for (const [skillId, questions] of bySkill) {
    assert.equal(new Set(questions.map((question) => question.questionType)).size, questions.length, `${skillId} question types are distinct`);
    assert.equal(new Set(questions.map((question) => question.prompt)).size, questions.length, `${skillId} prompts are distinct`);
    assert.equal(new Set(questions.map((question) => [...question.choices].sort().join('\u0000'))).size, questions.length, `${skillId} option sets are distinct`);
    assert.deepEqual([...new Set(questions.map((question) => question.progressionLevel))].sort(), [1, 2, 3, 4, 5]);
    if (!/^H0[1-7]$/u.test(skillId)) {
      const answerPositions = questions
        .sort((left, right) => Number(/-Q(\d{3})$/u.exec(left.id)[1]) - Number(/-Q(\d{3})$/u.exec(right.id)[1]))
        .map((question) => question.correctChoices[0]);
      assert.ok(new Set(answerPositions).size >= 3, `${skillId} varies the correct option across answer positions`);
      assert.ok(answerPositions.every((position, index) => index === 0 || position !== answerPositions[index - 1]), `${skillId} avoids repeating the correct position in adjacent questions`);
    }
  }
});

test('Git answer duplication is removed and applied questions include lesson examples', () => {
  const gitQuestions = bank.questions.filter((question) => question.skillId === 'G01');
  assert.equal(gitQuestions.length, 5);
  assert.equal(new Set(gitQuestions.map((question) => question.choices[question.correctChoices[0]])).size, 5);
  assert.ok(gitQuestions.some((question) => question.questionType === '程式碼線索辨認' && question.codeSnippet?.includes('git clone')));

  for (const question of bank.questions.filter((item) =>
    ['程式碼線索辨認', '範例結果推演', '錯誤原因診斷', '需求整合與驗收'].includes(item.questionType)
      && !item.skillId.startsWith('H')))
 {
    assert.ok(question.codeSnippet?.trim(), `${question.id} includes the example used by the question`);
  }
});

test('code-clue answers point to visible code and API Search now tests an actual request flow', () => {
  const codeQuestions = bank.questions.filter((question) => question.questionType === '程式碼線索辨認' && !question.skillId.startsWith('H'));
  for (const question of codeQuestions) {
    const correctChoice = question.choices[question.correctChoices[0]];
    const normalizeCodeWhitespace = (value) => value.replace(/\s+/gu, ' ').trim();
    assert.ok(normalizeCodeWhitespace(question.codeSnippet).includes(normalizeCodeWhitespace(correctChoice)), `${question.id} answer appears in its code example`);
    assert.ok(!['import', 'const', 'return', 'async'].includes(correctChoice), `${question.id} answer should be a useful code clue`);
    assert.ok(question.choices.every((choice) => !['import', 'const', 'return', 'async'].includes(choice)), `${question.id} distractors should not be isolated keywords`);
    assert.ok(question.choices.every((choice) => !/[=+*/|&?:,([{]\s*$/u.test(choice)), `${question.id} options should not end mid-expression`);
    assert.ok(question.choices.every((choice) => !/^(?:async|function\s+\w+\s*\([^)]*\)|(?:const|let|var)\s+\w+\s*=)$/u.test(choice)), `${question.id} options should contain a complete code clue`);
    assert.ok(question.choices.every((choice, index) => index === question.correctChoices[0] || !question.codeSnippet.includes(choice)), `${question.id} distractors must not also appear in its code example`);
    if (question.skillId.startsWith('C')) {
      assert.ok(question.choices.every((choice) => /^[^{}]+\{[^{}]+\}\s*$|^[-a-z]+\s*:\s*[^;{}]+;$/iu.test(choice)), `${question.id} CSS choices should be complete rules or declarations`);
    }
    if (question.skillId.startsWith('G')) {
      assert.ok(question.choices.every((choice) => /^(?:git\s+|npm\s+run\s+|printf\s+)/iu.test(choice)), `${question.id} Git choices should be complete commands`);
    }
    if (question.skillId.startsWith('H')) {
      assert.ok(question.choices.length >= 4, `${question.id} has four answer options`);
    }
  }
  const apiSearch = bank.questions.filter((question) => question.skillId === 'R20');
  assert.ok(apiSearch.some((question) => question.codeSnippet?.includes('AbortController')));
  assert.ok(apiSearch.some((question) => question.choices.some((choice) => choice.includes('/api/courses?q='))));
  const apiSearchCodeClue = apiSearch.find((question) => question.progressionLevel === 2);
  assert.equal(apiSearchCodeClue.choices[apiSearchCodeClue.correctChoices[0]], 'const response = await fetch(`/api/courses?q=${encodeURIComponent(term)}`, { signal: controller.signal });');
  assert.ok(apiSearchCodeClue.choices.every((choice) => !/[=$([{,]\s*$/u.test(choice)), 'code clues should not end with incomplete syntax');
  const gitIntro = bank.questions.find((question) => question.id === 'G01-Q002');
  assert.ok(gitIntro.codeSnippet?.includes('git clone'));
  assert.match(gitIntro.choices[gitIntro.correctChoices[0]], /^git clone/u);
  const gitDistributedConcept = bank.questions.find((question) => question.id === 'G01-Q001');
  assert.match(gitDistributedConcept.choices[gitDistributedConcept.correctChoices[0]], /完整提交歷史/u);
  assert.match(gitDistributedConcept.explanation, /離線/u);
  const gitConfig = bank.questions.find((question) => question.id === 'G02-Q005');
  assert.match(gitConfig.choices[gitConfig.correctChoices[0]], /--local/u);
  assert.match(gitConfig.choiceExplanations[gitConfig.correctChoices[0]], /--global/u);
  assert.match(gitConfig.explanation, /git config --local.*作者資訊.*--show-origin.*來源.*--global.*其他儲存庫/u);
  const gitConfigInit = bank.questions.find((question) => question.id === 'G02-Q002');
  assert.match(gitConfigInit.prompt, /建立本機 Git 儲存庫/u);
  assert.match(gitConfigInit.choices[gitConfigInit.correctChoices[0]], /git init/u);
  assert.match(gitConfigInit.choiceExplanations[0], /列出已設定遠端儲存庫的名稱和網址/u);
  assert.match(gitConfigInit.choiceExplanations[1], /查看檔案是否未追蹤、已修改或已暫存/u);
  assert.match(gitConfigInit.choiceExplanations[3], /指定檔案的變更放入索引.*下一次提交/u);
  assert.doesNotMatch(gitConfigInit.choiceExplanations.join('\n'), /題目程式碼沒有這段操作|「undefined」|合併衝突解決/u);
  for (const question of bank.questions.filter((item) => item.progressionLevel === 2 && !item.skillId.startsWith('H'))) {
    assert.doesNotMatch(question.choiceExplanations.join('\n'), /這不是題目指定的操作|不能完成題目要求/u, `${question.id} should explain the option's actual behavior without filler`);
  }
  const cssRule = bank.questions.find((question) => question.id === 'C01-Q002');
  assert.match(cssRule.prompt, /選取 \.card.*設定 color: #223、padding: 1rem/u);
  assert.doesNotMatch(cssRule.prompt, /核心操作/u);
  const gitPagesBuild = bank.questions.find((question) => question.id === 'G20-Q002');
  assert.match(gitPagesBuild.prompt, /檢查專案能否成功建置/u);
  assert.match(gitPagesBuild.choices[gitPagesBuild.correctChoices[0]], /^npm run build -- --base=/u);
  const gitPagesPublish = bank.questions.find((question) => question.id === 'G20-Q003');
  assert.match(gitPagesPublish.prompt, /依據什麼發布網站/u);
  assert.match(gitPagesPublish.choices[gitPagesPublish.correctChoices[0]], /發布來源更新網站/u);
  const gitOriginReview = bank.questions.find((question) => question.id === 'G01-Q005');
  assert.match(gitOriginReview.choices[gitOriginReview.correctChoices[0]], /git log/u);
  assert.match(gitOriginReview.choices[gitOriginReview.correctChoices[0]], /git status/u);
});

test('code explanations describe the selected line and whole-result explanations avoid duplicated conclusions', () => {
  const byId = new Map(bank.questions.map((question) => [question.id, question]));
  for (const question of bank.questions) {
    assert.doesNotMatch(question.choiceExplanations.join('\n'), /「undefined」/u, `${question.id} must name every referenced skill`);
  }

  const gitIndex = byId.get('G02-Q001');
  assert.match(gitIndex.choiceExplanations[0], /git status.*查看.*git add.*暫存/u);
  assert.match(gitIndex.choiceExplanations[2], /git commit.*版本快照.*git log.*提交歷史/u);

  const reactCleanup = byId.get('R16-Q002');
  const cleanupExplanation = reactCleanup.choiceExplanations[reactCleanup.choices.indexOf('return () => socket.close();')];
  assert.match(cleanupExplanation, /清理函式/u);
  assert.match(cleanupExplanation, /元件卸載/u);
  assert.doesNotMatch(cleanupExplanation, /呈現的畫面/u);

  const reactExport = byId.get('R16-Q002');
  const exportExplanation = reactExport.choiceExplanations[reactExport.choices.indexOf('export default App;')];
  assert.match(exportExplanation, /預設匯出/u);
  assert.match(exportExplanation, /import 載入/u);
  assert.doesNotMatch(exportExplanation, /回傳標題/u);

  for (const skillId of ['G02', 'C01', 'J01', 'R16']) {
    const resultQuestion = byId.get(`${skillId}-Q003`);
    const observation = resultQuestion.choices[resultQuestion.correctChoices[0]];
    if (skillId === 'G02') {
      assert.match(resultQuestion.explanation, /git init.*建立本機儲存庫.*user\.name.*user\.email.*提交.*--show-origin.*來源/u);
    } else {
      assert.equal(resultQuestion.explanation.split(observation).length - 1, 1, `${resultQuestion.id} states its result once`);
    }
    assert.doesNotMatch(resultQuestion.explanation, /範例中可觀察到/u);
  }
});

test('integration explanations explain the selected action instead of repeating a category checklist', () => {
  for (const question of bank.questions.filter((item) => item.progressionLevel === 5 && !item.skillId.startsWith('H0'))) {
    const correctChoice = question.choices[question.correctChoices[0]];
    if (question.id === 'G01-Q005') {
      assert.match(question.explanation, /git log --oneline -3.*最近三筆.*git status.*尚未提交/u);
    } else if (question.skillId.startsWith('H')) {
      assert.ok(question.explanation.length >= 20, `${question.id} explains the HTML answer`);
    } else {
      assert.equal(question.explanation, `${correctChoice.replace(/[。！？]+$/u, '')}。`, `${question.id} explains the actual selected validation step`);
    }
    assert.doesNotMatch(question.explanation, /只看初次載入|只看單一視窗|只測試預期輸入|只看命令成功訊息/u);
  }
});

test('code-choice explanations state what CSS, JavaScript, and React operations do', () => {
  const byId = new Map(bank.questions.map((question) => [question.id, question]));
  const correctExplanation = (id) => {
    const question = byId.get(id);
    return question.choiceExplanations[question.correctChoices[0]];
  };

  assert.match(correctExplanation('C09-Q002'), /邊框.*四角.*圓角.*陰影/u);
  assert.match(correctExplanation('J04-Q002'), /轉換成數字.*Number\("3"\).*數字 3/u);
  assert.match(correctExplanation('J10-Q002'), /從 0 開始.*增加 1.*小於 3.*輸出每輪的值/u);
  assert.match(correctExplanation('R04-Q002'), /section.*分組.*標題與內容/u);
  assert.match(correctExplanation('R14-Q002'), /狀態更新函式.*交給子元件.*更新父層資料/u);
});

test('question labels reflect the actual task in the retained HTML scenarios', () => {
  const htmlQuestions = bank.questions.filter((question) => /^H0[1-7]-/u.test(question.id));
  assert.equal(htmlQuestions.length, 56);
  const questionsByNode = new Map();
  for (const question of htmlQuestions) {
    const list = questionsByNode.get(question.skillId) ?? [];
    list.push(question);
    questionsByNode.set(question.skillId, list);
  }
  for (const [skillId, questions] of questionsByNode) {
    assert.equal(new Set(questions.map((question) => question.questionType)).size, 8, `${skillId} has distinct task labels`);
  }
  assert.equal(bank.questions.find((question) => question.id === 'H01-Q005').questionType, '版面需求判斷');
  assert.equal(bank.questions.find((question) => question.id === 'H04-Q005').questionType, '語氣強調辨認');
  assert.equal(bank.questions.find((question) => question.id === 'H06-Q005').questionType, '子清單結構修正');
});

test('stage-five questions describe a node-specific action and avoid generic release wording', () => {
  for (const question of bank.questions.filter((item) => item.progressionLevel === 5)) {
    const correct = question.choices[question.correctChoices[0]];
    assert.doesNotMatch(correct, /依範例設定操作/u, `${question.id} should describe an actual action`);
    assert.doesNotMatch(question.prompt, /的發布流程/u, `${question.id} should match its node`);
    if (question.authorship === 'question-bank-authored-candidate-2026-12-22' && !question.skillId.startsWith('H') && !question.skillId.startsWith('G')) {
      assert.match(correct, /。預期結果是/u, `${question.id} should separate the action from its expected outcome`);
    }
  }
  for (const question of bank.questions.filter((item) => item.skillId.startsWith('G'))) {
    assert.ok(question.choices.every((choice) => choice.length <= 180), `${question.id} options should fit the item limit`);
  }
});

test('generated questions use varied wording and clean Traditional Chinese punctuation', () => {
  for (const question of bank.questions.filter((item) => !item.skillId.startsWith('H'))) {
    const visibleCopy = [question.prompt, ...question.choices, ...question.choiceExplanations, question.explanation].join('\n');
    assert.doesNotMatch(visibleCopy, /；/u, `${question.id} should avoid stiff semicolon phrasing`);
    assert.doesNotMatch(visibleCopy, /[。！？][ \t]+(?=\S)/u, `${question.id} should not insert a space between Chinese sentences`);
  }
  const generatedQuestions = bank.questions.filter((question) =>
    question.authorship === 'question-bank-authored-candidate-2026-12-22');
  const normalizedPrompts = new Map();
  for (const question of generatedQuestions) {
    const normalizedPrompt = question.prompt.replace(/「[^」]+」/gu, '「TOPIC」');
    normalizedPrompts.set(normalizedPrompt, (normalizedPrompts.get(normalizedPrompt) ?? 0) + 1);
    const visibleCopy = [question.prompt, ...question.choices, ...question.choiceExplanations, question.explanation].join('\n');
    assert.doesNotMatch(visibleCopy, /[。！？][ \t]+(?=\S)/u, question.id + ' should not separate Chinese sentences with spaces');
    assert.doesNotMatch(visibleCopy, /[。；！？][ \t]+(?=[A-Za-z0-9])/u, question.id + ' should not add English spacing after Chinese punctuation');
    assert.doesNotMatch(visibleCopy, /[。！？]{2,}/u, question.id + ' should not repeat sentence punctuation');
    assert.ok(question.choices.every((choice) => !choice.endsWith('…')), question.id + ' should not end an option mid-sentence');
    assert.doesNotMatch(visibleCopy, /；/u, question.id + ' should use direct Chinese phrasing instead of semicolons');
  }
  assert.ok(
    Math.max(...normalizedPrompts.values()) <= 30,
    'Question stems should vary across nodes instead of reusing one phrase throughout a track.',
  );
  const pagesQuestion = bank.questions.find((question) => question.id === 'G20-Q005');
  assert.equal(pagesQuestion.choices[pagesQuestion.correctChoices[0]].includes('…'), false);
});

test('reviewed source notes are addressed in J17, J34, J35 and the J36 challenge', () => {
  const byId = new Map(bank.questions.map((question) => [question.id, question]));
  const j17 = byId.get('J17-Q003');
  assert.match(j17.codeSnippet, /暫時性死區/u);
  assert.match(j17.explanation, /ReferenceError/u);

  const j34 = byId.get('J34-Q003');
  assert.match(j34.codeSnippet, /response\.ok/u);
  assert.match(j34.codeSnippet, /await response\.json\(\)/u);
  assert.match(j34.choices[j34.correctChoices[0]], /404 或 500/u);

  const j35 = byId.get('J35-Q003');
  assert.match(j35.codeSnippet, /await save\(\)/u);
  assert.match(j35.codeSnippet, /catch/u);
  assert.match(j35.choices[j35.correctChoices[0]], /await/u);

  const j36 = byId.get('J36-Q005');
  assert.match(j36.codeSnippet, /encodeURIComponent/u);
  assert.match(j36.codeSnippet, /filter\(/u);
  assert.match(j36.codeSnippet, /localStorage/u);
  assert.match(j36.codeSnippet, /addEventListener\("click"/u);
});

test('result and integration explanations match the question evidence', () => {
  const byId = new Map(bank.questions.map((question) => [question.id, question]));
  for (const skillId of ['C01', 'J01', 'R01', 'G20']) {
    const resultQuestion = byId.get(`${skillId}-Q003`);
    assert.ok(resultQuestion.explanation.includes(resultQuestion.choices[resultQuestion.correctChoices[0]]), `${resultQuestion.id} explains its correct result`);
    assert.doesNotMatch(resultQuestion.explanation, /純語法範例可在|把 CSS 放在|範例使用 React 函式元件|可能改動檔案/u, `${resultQuestion.id} should not append unrelated setup instructions`);
  }

  const categoryWarningBySkill = {
    H08: ['頁面有內容', /標記/u],
    C01: ['單一視窗', /規則|窄螢幕/u],
    J01: ['最後一個輸出', /執行順序/u],
    R01: ['初次載入', /互動/u],
    G01: ['命令成功', /命令|狀態/u],
  };
  for (const [skillId, [warning, reasonPattern]] of Object.entries(categoryWarningBySkill)) {
    const integrationQuestion = byId.get(`${skillId}-Q005`);
    const warningIndex = integrationQuestion.choices.findIndex((choice) => choice.includes(warning));
    if (warningIndex !== -1) assert.match(integrationQuestion.choiceExplanations[warningIndex], reasonPattern, `${integrationQuestion.id} explanation refers to its distractor`);
  }

  const cssIntegration = byId.get('C01-Q005');
  assert.doesNotMatch(cssIntegration.choices[cssIntegration.correctChoices[0]], /窄螢幕/u, 'basic CSS verification should not introduce an unrelated responsive requirement');
  assert.match(byId.get('G20-Q005').prompt, /部署完成後/u);
});
