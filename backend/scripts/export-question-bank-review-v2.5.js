import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getTutorialTopic } from '../src/data/tutorials.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const bankPath = path.join(projectDirectory, 'docs/question-bank/bank-v2.5.json');
const outputPath = path.join(projectDirectory, 'docs/question-bank/review-v2.5.md');
const bank = JSON.parse(await readFile(bankPath, 'utf8'));
const categories = [
  { id: 'H', name: 'HTML' },
  { id: 'C', name: 'CSS' },
  { id: 'J', name: 'JavaScript' },
  { id: 'R', name: 'React' },
  { id: 'G', name: 'Git' },
];
const lines = [
  '# Skill Tree 五大技能題庫核對稿 v2.5',
  '',
  `題庫版本：${bank.bankVersion}。節點數：${bank.counts.activeSkillCount}。題目數：${bank.questions.length}。`,
  '此文件只列題目、作答所需程式碼、全部選項、各選項解析與整題解析，方便逐題核對。',
  '',
];

function addCodeBlock(language, value) {
  const safeFence = '`'.repeat(Math.max(3, ...[...value.matchAll(/`+/gu)].map((match) => match[0].length + 1)));
  lines.push(`${safeFence}${language || ''}`, value, safeFence, '');
}

function addQuestion(question, number) {
  const correctIndex = question.correctChoices[0];
  lines.push(`#### 題目 ${String(number).padStart(2, '0')}｜第 ${question.progressionLevel ?? '—'} 階｜${question.questionType || '未分類'}`, '');
  lines.push(`**題目** ${question.prompt}`, '');
  if (question.codeSnippet?.trim()) {
    lines.push('**題目程式碼**', '');
    addCodeBlock('', question.codeSnippet);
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
  for (const skillId of skillIds) {
    const title = getTutorialTopic(skillId);
    const questions = bank.questions.filter((question) => question.skillId === skillId);
    lines.push(`### ${skillId}｜${title}`, '');
    questions.forEach((question, index) => addQuestion(question, index + 1));
  }
}

await writeFile(outputPath, `${lines.join('\n')}\n`, 'utf8');
console.log(`Wrote ${path.relative(projectDirectory, outputPath)} with ${bank.questions.length} questions across ${bank.counts.activeSkillCount} skills.`);
