import assert from 'node:assert/strict';
import test from 'node:test';
import { getMemberXpTotal, getQuizAttemptXpStatus } from '../src/services/xp-service.js';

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

test('reads first-pass XP state from the owned attempt, outbox, and ledger', async () => {
  const calls = [];
  const database = {
    async query(sql, values) {
      calls.push({ sql, values });
      return { rows: [{ xpStatus: 'pending', xpAmount: null }] };
    },
  };

  assert.deepEqual(
    await getQuizAttemptXpStatus(database, { userId: '42', attemptId: 'attempt-uuid' }),
    { xpStatus: 'pending', xpAmount: null },
  );
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /user_skill_completions/u);
  assert.match(calls[0].sql, /xp_outbox/u);
  assert.match(calls[0].sql, /xp_ledger/u);
  assert.match(calls[0].sql, /attempt\.user_id = \$2/u);
  assert.match(calls[0].sql, /event\.source_id = attempt\.id::text/u);
  assert.deepEqual(calls[0].values, ['attempt-uuid', '42']);
});

test('does not award XP for an unsuccessful attempt or a later pass of the same node', async () => {
  for (const xpStatus of ['not_earned', 'not_first_pass']) {
    const database = { async query() { return { rows: [{ xpStatus, xpAmount: 0 }] }; } };
    assert.deepEqual(
      await getQuizAttemptXpStatus(database, { userId: '42', attemptId: 'attempt-uuid' }),
      { xpStatus, xpAmount: 0 },
    );
  }
});
