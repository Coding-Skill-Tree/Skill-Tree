import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { learningConcepts } from '../src/data/learning-content.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const bank = JSON.parse(await readFile(path.join(projectDirectory, 'docs/question-bank/bank-v2.3.json'), 'utf8'));
const auditCsv = await readFile(path.join(projectDirectory, 'docs/question-bank/review-v2.3.csv'), 'utf8');
const migration = await readFile(path.join(backendDirectory, 'migrations/019_question_bank_v2_3_review.sql'), 'utf8');
const curriculumSql = await readFile(path.join(backendDirectory, 'migrations/013_skill_map_curriculum.sql'), 'utf8');
const activeSkillIds = [...curriculumSql.matchAll(/\(\s*'([HCJRG]\d{2})',/gu)].map((match) => match[1]);

test('V2.3 contains an audited question set for every active node', () => {
  assert.equal(bank.bankVersion, 3);
  assert.equal(bank.counts.activeSkillCount, 132);
  assert.equal(bank.counts.questionCount, 681);
  assert.equal(bank.counts.retainedOriginalQuestions, 56);
  assert.equal(bank.counts.rewrittenTemplateQuestions, 625);
  assert.equal(bank.readiness.independentSubjectMatterReviewer, null);
  assert.equal(bank.questions.length, 681);
  assert.equal(new Set(activeSkillIds).size, 132);

  const bySkill = new Map(activeSkillIds.map((skillId) => [skillId, []]));
  const seenIds = new Set();
  const seenPrompts = new Set();
  const sourceIds = new Set(bank.sources.map((source) => source.sourceId));
  for (const question of bank.questions) {
    assert.ok(bySkill.has(question.skillId), `${question.id} references an active node`);
    assert.equal(question.status, 'published');
    assert.equal(question.answerMode, 'single');
    assert.equal(question.choices.length, 3);
    assert.equal(new Set(question.choices).size, 3);
    assert.equal(question.correctChoices.length, 1);
    assert.ok([0, 1, 2].includes(question.correctChoices[0]));
    assert.equal(question.choiceExplanations.length, 3);
    assert.ok(question.choiceExplanations.every((text) => text.trim()));
    assert.ok(question.prompt.trim() && question.prompt.length <= 500);
    assert.ok(question.choices.every((choice) => choice.trim() && choice.length <= 180));
    assert.ok(question.explanation.trim() && question.explanation.length <= 1200);
    assert.ok(question.sourceRefs.every((sourceId) => sourceIds.has(sourceId)));
    assert.ok(!seenIds.has(question.id), `question ID ${question.id} is unique`);
    const promptKey = `${question.skillId}\0${question.prompt}`;
    assert.ok(!seenPrompts.has(promptKey), `prompt ${question.id} is unique for its node`);
    seenIds.add(question.id);
    seenPrompts.add(promptKey);
    bySkill.get(question.skillId).push(question);
  }

  assert.ok([...bySkill.values()].every((questions) => questions.length >= 5));
  for (const [skillId, questions] of bySkill) {
    if (/^H0[1-7]$/u.test(skillId)) assert.equal(questions.length, 8);
    else assert.equal(questions.length, 5);
  }

  assert.equal(auditCsv.trim().split('\n').length, 682);
  assert.ok(auditCsv.includes('void elements')); // audit rows include the reviewed rule basis
  assert.ok(migration.includes('question_bank_code'));
  assert.ok(migration.includes('source_refs'));
  assert.ok(migration.includes("<> 681"));
  assert.equal(learningConcepts.size, 132);
});

test('the rewritten question set no longer uses the original generic generated prompts', () => {
  const generated = bank.questions.filter((question) => !/^H0[1-7]-/u.test(question.id));
  assert.equal(generated.length, 625);
  assert.ok(generated.every((question) => !question.prompt.startsWith('準備處理')));
  assert.ok(generated.every((question) => !question.explanation.includes('辨認題目指定的節點')));
  assert.ok(generated.every((question) => question.difficulty === 'beginner'));
  assert.ok(generated.every((question) => !/[。；]{2}/u.test(question.explanation)));
  assert.ok(generated.every((question) => typeof question.learningObjective === 'string' && question.learningObjective.trim()));
});
