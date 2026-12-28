import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectQuestions } from '../src/lib/quiz-utils.js';

test('question selection returns a bounded, unique shuffled subset without mutating the source', () => {
  const questions = ['a', 'b', 'c', 'd', 'e'];
  const selected = selectQuestions(questions, 3, () => 0);

  assert.deepEqual(selected, ['b', 'c', 'd']);
  assert.equal(new Set(selected).size, 3);
  assert.deepEqual(questions, ['a', 'b', 'c', 'd', 'e']);
});

test('question selection rejects invalid counts', () => {
  assert.throws(() => selectQuestions(['a'], 2), TypeError);
  assert.throws(() => selectQuestions(['a'], -1), TypeError);
  assert.throws(() => selectQuestions(['a'], 1.5), TypeError);
});

test('progressive quiz selection includes one question from every level in ascending order', () => {
  const questions = [
    { id: '1a', progressionLevel: 1 },
    { id: '1b', progressionLevel: 1 },
    { id: '2a', progressionLevel: 2 },
    { id: '2b', progressionLevel: 2 },
    { id: '3a', progressionLevel: 3 },
    { id: '3b', progressionLevel: 3 },
    { id: '4', progressionLevel: 4 },
    { id: '5', progressionLevel: 5 },
  ];
  const selected = selectQuestions(questions, 5, () => 0);

  assert.deepEqual(selected.map((question) => question.progressionLevel), [1, 2, 3, 4, 5]);
  assert.equal(new Set(selected.map((question) => question.progressionLevel)).size, 5);
  assert.deepEqual(questions.map((question) => question.id), ['1a', '1b', '2a', '2b', '3a', '3b', '4', '5']);
});

test('progressive question selection falls back to a shuffled subset when levels are incomplete', () => {
  const questions = [
    { id: 'a', progressionLevel: 1 },
    { id: 'b', progressionLevel: 2 },
    { id: 'c', progressionLevel: 4 },
  ];

  const selected = selectQuestions(questions, 3, () => 0);
  assert.deepEqual(selected.map((question) => question.progressionLevel), [2, 4, 1]);
});
