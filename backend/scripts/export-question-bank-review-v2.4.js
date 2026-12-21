import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTutorial, getTutorialTopic } from '../src/data/tutorials.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const bankPath = path.join(projectDirectory, 'docs/question-bank/bank-v2.4.json');
const outputPath = path.join(projectDirectory, 'docs/question-bank/review-v2.4.md');
const bank = JSON.parse(await readFile(bankPath, 'utf8'));
const categories = [
  { id: 'H', name: 'HTML' },
  { id: 'C', name: 'CSS' },
  { id: 'J', name: 'JavaScript' },
  { id: 'R', name: 'React' },
  { id: 'G', name: 'Git' },
];
const lines = [
  '# Skill Tree 題庫與節點教學核對稿 v2.4',
  '',
  `題庫版本：${bank.bankVersion}。節點數：${bank.counts.activeSkillCount}。題目數：${bank.questions.length}。`,
  '每題列出題型、漸進階段、題目、全部選項、各選項解析及整題解析。各節點的程式碼範例列在題目之前，題目使用相同範例時會註明共用。',
  '',
];

function addCodeBlock(language, value) {
  const safeFence = '`'.repeat(Math.max(3, ...[...value.matchAll(/`+/gu)].map((match) => match[0].length + 1)));
  lines.push(`${safeFence}${language || ''}`, value, safeFence, '');
}

function addQuestion(question, number, sharedCode) {
  const correctIndex = question.correctChoices[0];
  lines.push(`#### 題目 ${String(number).padStart(2, '0')}｜第 ${question.progressionLevel ?? '—'} 階｜${question.questionType || '未分類'}`, '');
  lines.push(`**題目** ${question.prompt}`, '');
  if (question.codeSnippet?.trim()) {
    if (question.codeSnippet === sharedCode) {
      lines.push('**程式碼** 共用本節上方的教學範例。', '');
    } else {
      lines.push('**程式碼**', '');
      addCodeBlock('', question.codeSnippet);
    }
  }
  lines.push('**選項與逐項解析**', '');
  question.choices.forEach((choice, index) => {
    const label = String.fromCharCode(65 + index);
    lines.push(`- ${label}${index === correctIndex ? '（正確答案）' : ''}｜${choice}`);
    lines.push(`  - 解析：${question.choiceExplanations[index]}`);
  });
  lines.push('', `**題目解析** ${question.explanation}`, '');
}

for (const category of categories) {
  lines.push(`## ${category.name}`, '');
  const skillIds = [...new Set(bank.questions.filter((question) => question.skillId.startsWith(category.id)).map((question) => question.skillId))];
  for (const [skillIndex, skillId] of skillIds.entries()) {
    const title = getTutorialTopic(skillId);
    const tutorial = buildTutorial({ skillId, title, topic: title, category: category.name }, {
      previousTitle: skillIndex > 0 ? getTutorialTopic(skillIds[skillIndex - 1]) : null,
      nextTitle: skillIndex < skillIds.length - 1 ? getTutorialTopic(skillIds[skillIndex + 1]) : null,
    });
    if (!tutorial) throw new Error(`Missing teaching content for ${skillId}`);
    const questions = bank.questions.filter((question) => question.skillId === skillId);
    lines.push(`### ${skillId}｜${title}`, '');
    if (tutorial.description) lines.push(`**節點說明** ${tutorial.description}`, '');
    lines.push('#### 教學內容', '');
    tutorial.lessons.forEach((lesson) => lines.push(`- ${lesson}`));
    lines.push('', '#### 學習重點', '');
    tutorial.learningPoints.forEach((point) => lines.push(`- ${point}`));
    lines.push('', '#### 關鍵詞', '');
    tutorial.keyTerms.forEach((term) => lines.push(`- ${term.english}｜${term.chinese}${term.description ? `｜${term.description}` : ''}`));
    lines.push('', `#### 程式碼範例（${tutorial.codeLanguage}）`, '', `**情境** ${tutorial.codeContext}`, '');
    addCodeBlock(tutorial.codeLanguage, tutorial.codeExample);
    lines.push(`**逐步說明** ${tutorial.codeWalkthrough}`, '');
    lines.push(`**預期結果** ${tutorial.expectedObservation}`, '');
    lines.push(`**引導練習** ${tutorial.guidedPractice}`, '');
    lines.push(`**常見錯誤** ${tutorial.commonPitfall}`, '');
    const sourceLinks = tutorial.sourceRefs.map((source) => source.url
      ? `[${source.label || source.url}](${source.url})`
      : String(source.label || source.id || source));
    lines.push(`**參考來源** ${sourceLinks.join('、') || '未列出'}`, '');
    lines.push('#### 題目、選項與解析', '');
    questions.forEach((question, index) => addQuestion(question, index + 1, tutorial.codeExample));
  }
}

await writeFile(outputPath, `${lines.join('\n')}\n`, 'utf8');
console.log(`Wrote ${path.relative(projectDirectory, outputPath)} with ${bank.questions.length} questions across ${bank.counts.activeSkillCount} skills.`);
