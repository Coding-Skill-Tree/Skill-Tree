import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMemberLevel } from '../src/lib/member-level.js';

test('XP thresholds are shared with the frontend level display', () => {
  for (const [xp, level] of [
    ['0', 1], ['49', 1], ['50', 2], ['119', 2], ['120', 3],
    ['219', 3], ['220', 4], ['349', 4], ['350', 5],
    ['9007199254740993', 5],
  ]) {
    assert.equal(getMemberLevel(xp), level);
  }
});

test('invalid XP cannot change the persisted member level', () => {
  for (const xp of [-1, '-1', '01', '1.5', null, undefined]) {
    assert.throws(() => getMemberLevel(xp), /non-negative integer/u);
  }
});
