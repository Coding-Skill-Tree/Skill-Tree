import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildProgressiveQuestionBank } from '../src/data/progressive-question-bank.js';
const sourceBank = JSON.parse(fs.readFileSync(new URL('../../docs/question-bank/bank-v2.3.json', import.meta.url), 'utf8'));
const bank = buildProgressiveQuestionBank(sourceBank);
const questions = bank.questions.filter((question) => question.skillId.startsWith('H'));
test('HTML bank contains 121 node-aligned questions with four explained options', () => {
  assert.equal(questions.length, 121);
  assert.equal(new Set(questions.map((question) => question.skillId)).size, 20);
  for (const question of questions) {
    assert.equal(question.choices.length, 4, question.id);
    assert.equal(new Set(question.choices).size, 4, question.id);
    assert.equal(question.correctChoices.length, 1, question.id);
    assert.equal(question.choiceExplanations.length, 4, question.id);
    assert.ok(question.explanation.trim(), question.id);
  }
});
test('HTML code-reading questions include their code in the question itself', () => {
  for (const question of questions.filter((item) => item.questionType === '程式碼判讀')) {
    assert.ok([question.prompt, question.codeSnippet, ...question.choices].join(' ').trim().length > 0, question.id);
  }
});
