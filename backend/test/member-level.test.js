import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMemberLevel } from '../src/lib/member-level.js';

test('XP thresholds are shared with the frontend level display', () => {
  for (const [xp, level] of [
    ['0', 1], ['99', 1], ['100', 2], ['299', 2], ['300', 3],
    ['699', 3], ['700', 4], ['1499', 4], ['1500', 5], ['3099', 5], ['3100', 6],
    ['6299', 6], ['6300', 7], ['12699', 7], ['12700', 8], ['9007199254740993', 8],
  ]) {
    assert.equal(getMemberLevel(xp), level);
  }
});

test('invalid XP cannot change the persisted member level', () => {
  for (const xp of [-1, '-1', '01', '1.5', null, undefined]) {
    assert.throws(() => getMemberLevel(xp), /non-negative integer/u);
  }
});
