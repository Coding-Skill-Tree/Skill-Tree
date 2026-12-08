import assert from 'node:assert/strict';
import test from 'node:test';
import { getMemberXpTotal } from '../src/services/xp-service.js';

test('reads the posted XP sum using only the authenticated member ID', async () => {
  const calls = [];
  const database = {
    async query(sql, values) {
      calls.push({ sql, values });
      return { rows: [{ totalXp: '1250' }] };
    },
  };

  assert.equal(await getMemberXpTotal(database, '42'), '1250');
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /SUM\(amount\)/u);
  assert.match(calls[0].sql, /WHERE user_id = \$1/u);
  assert.deepEqual(calls[0].values, ['42']);
});

test('returns zero when the ledger aggregate has no row', async () => {
  const database = { async query() { return { rows: [] }; } };
  assert.equal(await getMemberXpTotal(database, '42'), '0');
});
