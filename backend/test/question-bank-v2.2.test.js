import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const questionBank = JSON.parse(
  await readFile(path.join(projectDirectory, 'docs/question-bank/bank-v2.2.json'), 'utf8'),
);
const curriculumSql = await readFile(
  path.join(backendDirectory, 'migrations/013_skill_map_curriculum.sql'),
  'utf8',
);
const activeSkillIds = [...curriculumSql.matchAll(/\(\s*'([HCJRG]\d{2})',/gu)]
  .map((match) => match[1]);

test('V2.2 question bank covers every active curriculum node and the five-question gate', () => {
  assert.equal(questionBank.curriculum, 'Skill Tree V2.2');
  assert.equal(questionBank.counts.activeSkillCount, 132);
  assert.equal(questionBank.counts.minimumPerSkill, 5);
  assert.equal(questionBank.questions.length, questionBank.counts.questionCount);
  assert.equal(new Set(activeSkillIds).size, 132);

  const questionsBySkill = new Map(activeSkillIds.map((skillId) => [skillId, []]));
  const questionIds = new Set();
  const promptKeys = new Set();
  for (const question of questionBank.questions) {
    assert.ok(questionsBySkill.has(question.skillId), question.id + ' points to an active skill');
    assert.equal(question.status, 'published');
    assert.equal(question.answerMode, 'single');
    assert.equal(question.choices.length, 3);
    assert.equal(new Set(question.choices).size, 3);
    assert.equal(question.correctChoices.length, 1);
    assert.ok([0, 1, 2].includes(question.correctChoices[0]));
    assert.equal(question.choiceExplanations.length, 3);
    assert.ok(question.choiceExplanations.every((value) => value.trim().length > 0));
    assert.ok(question.explanation.trim().length > 0);
    assert.ok(question.choices.every((value) => value.trim().length > 0 && value.length <= 180));
    assert.ok(question.prompt.trim().length > 0 && question.prompt.length <= 500);
    assert.ok(question.explanation.length <= 1200);
    assert.ok(question.choiceExplanations.every((value) => value.length <= 1200));
    assert.ok(!questionIds.has(question.id), 'question ID ' + question.id + ' is unique');
    const promptKey = question.skillId + '\u0000' + question.prompt;
    assert.ok(!promptKeys.has(promptKey), 'prompt for ' + question.skillId + ' is unique');
    questionIds.add(question.id);
    promptKeys.add(promptKey);
    questionsBySkill.get(question.skillId).push(question);
  }

  assert.equal(questionsBySkill.size, 132);
  assert.ok([...questionsBySkill.values()].every((questions) => questions.length >= 5));
  assert.equal(questionBank.counts.minimumQuestionCount, 660);
});
