import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  claimXpOutboxEvents,
  failXpOutboxEvent,
  processXpOutboxEvent,
  runXpOutboxBatch,
  XP_WORKER_CONFIG,
  xpAwardByNodeType,
} from '../src/services/xp-worker.js';

const event = {
  eventId: 'a7a2e49f-811f-4d77-9b83-c25d4cf027e1',
  userId: '42',
  sourceType: 'quiz_attempt',
  sourceId: 'f3a8b630-f355-4c9a-a22a-1654a841cdb0',
  eventType: 'skill.first_pass',
  payload: {
    skillId: 'H01',
    attemptId: 'f3a8b630-f355-4c9a-a22a-1654a841cdb0',
    catalogVersion: 2,
    completedAt: '2026-12-04T00:00:00.000Z',
  },
  attempts: 1,
  leaseToken: 'f6d652ec-5f45-40ae-839f-28af6455c872',
};

function fakePool(handler) {
  const calls = [];
  const client = {
    async query(sql, values) {
      calls.push({ sql, values });
      return handler(sql, values);
    },
    release() { calls.push({ sql: 'RELEASE' }); },
  };
  return { calls, query: client.query, async connect() { return client; } };
}

test('award schedule maps the formal catalog node types to the approved XP values', () => {
  assert.deepEqual(xpAwardByNodeType, {
    lesson: 100,
    'unit-challenge': 150,
    'final-challenge': 200,
  });
});

test('Worker claim uses one SQL statement with optional exhausted-lease recovery', async () => {
  const pool = fakePool((sql) => sql.includes('FOR UPDATE SKIP LOCKED')
    ? { rows: [{ ...event }], rowCount: 1 }
    : { rows: [], rowCount: 0 });
  const claimed = await claimXpOutboxEvents(pool);

  assert.equal(claimed.length, 1);
  assert.equal(claimed[0].leaseToken, event.leaseToken);
  assert.equal(pool.calls.length, 1);
  assert.match(pool.calls[0].sql, /attempts >= \$1/u);
  assert.match(pool.calls[0].sql, /FOR UPDATE SKIP LOCKED/u);
  assert.deepEqual(pool.calls[0].values, [5, 1, 60, null, true]);
  await claimXpOutboxEvents(pool, null, false);
  assert.equal(pool.calls.length, 2);
  assert.deepEqual(pool.calls[1].values, [5, 1, 60, null, false]);
  assert.deepEqual(XP_WORKER_CONFIG, {
    maxAttempts: 5,
    leaseSeconds: 60,
    batchLimit: 1,
    retryDelaySeconds: [30, 60, 120, 300],
  });
});

function successfulProcessingPool(previousLevel, totalXp) {
  return fakePool((sql, values) => {
    if (sql.includes('SELECT event.event_id')) {
      return { rows: [{
        eventId: event.eventId,
        userId: event.userId,
        sourceType: event.sourceType,
        sourceId: event.sourceId,
        eventType: event.eventType,
        status: 'processing',
        leaseToken: event.leaseToken,
        leaseActive: true,
        payload: event.payload,
        nodeType: 'unit-challenge',
      }], rowCount: 1 };
    }
    if (sql.includes('SELECT level FROM member_profiles')) {
      return { rows: [{ level: previousLevel }], rowCount: 1 };
    }
    if (sql.includes('INSERT INTO xp_ledger')) return { rows: [{ event_id: event.eventId }], rowCount: 1 };
    if (sql.includes('SELECT COALESCE(SUM(amount)')) {
      return { rows: [{ totalXp }], rowCount: 1 };
    }
    if (sql.includes('INSERT INTO member_notifications')) {
      return { rows: [{ id: values[0] }], rowCount: 1 };
    }
    if (sql.includes('UPDATE xp_outbox')) return { rows: [], rowCount: 1 };
    return { rows: [], rowCount: 0 };
  });
}

test('processing writes the ledger and acknowledges the event in the same transaction', async () => {
  const pool = successfulProcessingPool(1, '150');

  assert.deepEqual(await processXpOutboxEvent(pool, event), { status: 'completed', amount: 150 });
  const ledgerCall = pool.calls.find((call) => call.sql.includes('INSERT INTO xp_ledger'));
  const completeCall = pool.calls.find((call) => call.sql.includes('UPDATE xp_outbox'));
  assert.deepEqual(ledgerCall.values, [event.eventId, event.userId, 150, 'skill.first_pass']);
  assert.deepEqual(completeCall.values, [event.eventId, event.leaseToken, 150]);
  const snapshotCall = pool.calls.find((call) => call.sql.includes('SELECT event.event_id'));
  assert.equal(pool.calls[0].sql, 'BEGIN ISOLATION LEVEL READ COMMITTED');
  assert.match(pool.calls[1].sql, /pg_advisory_xact_lock/u);
  assert.deepEqual(pool.calls[1].values, [event.userId]);
  assert.equal(pool.calls[2], snapshotCall);
  assert.match(snapshotCall.sql, /skill_catalog_node_types/u);
  assert.deepEqual(snapshotCall.values, [event.eventId, event.payload.catalogVersion]);
  const notificationCalls = pool.calls.filter(
    (call) => call.sql.includes('INSERT INTO member_notifications'),
  );
  assert.equal(notificationCalls.length, 1);
  assert.deepEqual(notificationCalls[0].values.slice(1), [
    event.userId,
    'level_up',
    event.eventId,
    '等級提升',
    '恭喜提升至 Lv.2（原本 Lv.1）',
  ]);
  assert.ok(pool.calls.indexOf(notificationCalls[0]) < pool.calls.indexOf(completeCall));
  assert.equal(pool.calls.at(-2).sql, 'COMMIT');
});

test('processing without a level increase does not create a notification', async () => {
  const pool = successfulProcessingPool(2, '250');

  assert.deepEqual(await processXpOutboxEvent(pool, event), {
    status: 'completed',
    amount: 150,
  });

  assert.equal(
    pool.calls.some((call) => call.sql.includes('INSERT INTO member_notifications')),
    false,
  );
  assert.equal(pool.calls.at(-2).sql, 'COMMIT');
});

test('a stale lease cannot post a ledger entry', async () => {
  const pool = fakePool((sql) => sql.includes('SELECT event.event_id')
    ? { rows: [{ ...event, status: 'processing', leaseToken: 'old-token', leaseActive: false, nodeType: 'lesson' }], rowCount: 1 }
    : { rows: [], rowCount: 0 });

  assert.deepEqual(await processXpOutboxEvent(pool, event), { status: 'lease_lost' });
  assert.equal(pool.calls.some((call) => call.sql.includes('INSERT INTO xp_ledger')), false);
  assert.equal(pool.calls.at(-2).sql, 'COMMIT');
});

test('ledger or acknowledgement errors roll back both writes', async () => {
  const pool = fakePool((sql) => {
    if (sql.includes('SELECT event.event_id')) return { rows: [{
      eventId: event.eventId,
      userId: event.userId,
      sourceType: event.sourceType,
      sourceId: event.sourceId,
      eventType: event.eventType,
      status: 'processing',
      leaseToken: event.leaseToken,
      leaseActive: true,
      payload: event.payload,
      nodeType: 'lesson',
    }], rowCount: 1 };
    if (sql.includes('SELECT level FROM member_profiles')) {
      return { rows: [{ level: 1 }], rowCount: 1 };
    }
    if (sql.includes('INSERT INTO xp_ledger')) return { rows: [], rowCount: 0 };
    if (sql.includes('SELECT user_id::text')) return { rows: [{ userId: event.userId, amount: 99, reason: 'skill.first_pass' }], rowCount: 1 };
    return { rows: [], rowCount: 0 };
  });

  await assert.rejects(processXpOutboxEvent(pool, event), /Existing ledger entry conflicts/u);
  assert.equal(
    pool.calls.some((call) => call.sql.includes('INSERT INTO member_notifications')),
    false,
  );
  assert.equal(pool.calls.at(-2).sql, 'ROLLBACK');
});

test('transient failure schedules the adopted backoff and only updates the matching lease', async () => {
  const calls = [];
  const pool = { async query(sql, values) {
    calls.push({ sql, values });
    return { rowCount: 1 };
  } };
  assert.equal(await failXpOutboxEvent(pool, event, Object.assign(new Error('temporary'), { code: '08006' })), true);
  assert.match(calls[0].sql, /lease_token = \$2/u);
  assert.deepEqual(calls[0].values, [event.eventId, event.leaseToken, false, 30, '08006', 'Temporary database or worker operation failed']);
});

test('transient retries use 30/60/120/300 seconds and the fifth failure is terminal', async () => {
  const calls = [];
  const pool = { async query(_sql, values) { calls.push(values); return { rowCount: 1 }; } };
  for (let attempts = 1; attempts <= 5; attempts++) {
    await failXpOutboxEvent(pool, { ...event, attempts }, Object.assign(new Error('db'), { code: '08006' }));
  }
  assert.deepEqual(calls.map((values) => values[3]), [30, 60, 120, 300, 0]);
  assert.deepEqual(calls.map((values) => values[2]), [false, false, false, false, true]);
});

test('permanent event errors stop retrying immediately', async () => {
  let updateValues;
  const pool = { async query(_sql, values) { updateValues = values; return { rowCount: 1 }; } };
  await failXpOutboxEvent(pool, event, Object.assign(new Error('invalid payload'), {
    code: 'INVALID_EVENT',
    permanent: true,
  }));
  assert.equal(updateValues[2], true);
  assert.equal(updateValues[3], 0);
  assert.equal(updateValues[4], 'INVALID_EVENT');
});

test('an invalid event is isolated to its own batch result and reported under its lease', async () => {
  const calls = [];
  const pool = {
    async connect() {
      return {
        async query(sql, values) {
          calls.push({ sql, values });
          if (sql.includes('FOR UPDATE SKIP LOCKED')) return { rows: [{ ...event, eventType: 'unsupported.type' }], rowCount: 1 };
          return { rows: [], rowCount: 0 };
        },
        release() {},
      };
    },
    async query(sql, values) {
      calls.push({ sql, values });
      if (sql.includes('FOR UPDATE SKIP LOCKED')) return { rows: [{ ...event, eventType: 'unsupported.type' }] };
      return { rowCount: 1 };
    },
  };

  const result = await runXpOutboxBatch(pool);
  assert.equal(result[0].status, 'failed');
  assert.equal(calls.some((call) => call.sql.startsWith('UPDATE xp_outbox') && call.sql.includes('lease_token = $2')), true);
});
