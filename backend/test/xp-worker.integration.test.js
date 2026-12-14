import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import 'dotenv/config';
import {
  claimXpOutboxEvents,
  failXpOutboxEvent,
  processXpOutboxEvent,
  runXpOutboxBatch,
  xpAwardByNodeType,
} from '../src/services/xp-worker.js';
import { getMemberLevel } from '../src/lib/member-level.js';

function databaseIdentity(value) {
  const url = new URL(value);
  const host = ['localhost', '127.0.0.1', '::1'].includes(url.hostname.toLowerCase())
    ? 'loopback'
    : url.hostname.toLowerCase();
  return { host, port: url.port || '5432', database: decodeURIComponent(url.pathname.slice(1)).toLowerCase() };
}

const testUrl = process.env.TEST_DATABASE_URL?.trim();
if (!testUrl) throw new Error('D-01 PostgreSQL tests require TEST_DATABASE_URL.');
const testIdentity = databaseIdentity(testUrl);
if (!/(?:^|[_-])test(?:$|[_-])/u.test(testIdentity.database)) {
  throw new Error('D-01 PostgreSQL tests require a dedicated database name containing test.');
}
if (process.env.NODE_ENV !== 'test'
  && process.env.DATABASE_URL?.trim()
  && JSON.stringify(testIdentity) === JSON.stringify(databaseIdentity(process.env.DATABASE_URL.trim()))) {
  throw new Error('D-01 PostgreSQL tests refuse to use the development DATABASE_URL.');
}
// 先完成隔離檢查，再把應用程式 pool 指向專用測試 DB，避免誤用一般 DATABASE_URL。
process.env.DATABASE_URL = testUrl;
process.env.DATABASE_MIGRATION_URL = testUrl;
const { pool, closePool } = await import('../src/db/pool.js');

const fixtures = new Map();
const staleFixtureEmailPattern = 'xp-worker-d01-%@example.test';
let catalogVersion;
let catalogSkills;

async function createFixture({ userId: existingUserId, skillId, eventType = 'skill.first_pass', version = catalogVersion, attempts = 0 } = {}) {
  let userId = existingUserId;
  if (!userId) {
    const userEmail = `xp-worker-d01-${randomUUID()}@example.test`;
    const user = await pool.query(
      `INSERT INTO users(email_normalized, password_hash, email_verified_at)
       VALUES ($1, 'test-only-hash', now()) RETURNING id::text AS id`,
      [userEmail],
    );
    userId = user.rows[0].id;
  }
  const attemptId = randomUUID();
  const eventId = randomUUID();
  const actualSkillId = skillId ?? catalogSkills[0].skill_id;
  await pool.query(
    `INSERT INTO xp_outbox
       (event_id, user_id, source_type, source_id, event_type, amount, payload, attempts)
     VALUES ($1, $2, 'quiz_attempt', $3, $4, NULL, $5::jsonb, $6)`,
    [eventId, userId, attemptId, eventType, JSON.stringify({
      skillId: actualSkillId,
      attemptId,
      catalogVersion: version,
      completedAt: new Date().toISOString(),
    }), attempts],
  );
  const fixture = { eventId, userId, attemptId, skillId: actualSkillId };
  fixtures.set(eventId, fixture);
  return fixture;
}

async function eventRow(eventId) {
  const result = await pool.query(
    `SELECT status, attempts, amount, lease_token::text AS lease_token,
            lease_expires_at, available_at, last_failed_at, last_error_code,
            last_error, terminal_at
     FROM xp_outbox WHERE event_id = $1`,
    [eventId],
  );
  return result.rows[0];
}

async function ledgerRows(eventId) {
  const result = await pool.query(
    'SELECT user_id::text AS user_id, amount, reason FROM xp_ledger WHERE event_id = $1',
    [eventId],
  );
  return result.rows;
}

async function setFailpoint(eventId, action) {
  await pool.query(
    `INSERT INTO xp_worker_test_failpoints(event_id, action)
     VALUES ($1, $2) ON CONFLICT (event_id) DO UPDATE SET action = EXCLUDED.action`,
    [eventId, action],
  );
}

async function removeFailpoint(eventId) {
  await pool.query('DELETE FROM xp_worker_test_failpoints WHERE event_id = $1', [eventId]);
}

before(async () => {
  const identity = await pool.query(
    `SELECT current_database() AS database, inet_server_addr()::text AS host,
            inet_server_port() AS port, current_setting('server_version_num')::integer AS version_num`,
  );
  const actual = identity.rows[0];
  if (actual.database !== testIdentity.database
    || actual.port !== Number(testIdentity.port)
    || !['127.0.0.1/32', '::1/128'].includes(actual.host)) {
    throw new Error('Refusing PostgreSQL integration tests: actual server identity differs from the validated local TEST_DATABASE_URL.');
  }
  if (actual.version_num < 170000 || actual.version_num >= 180000) {
    throw new Error(`D-01 integration tests require PostgreSQL 17; found ${actual.version_num}.`);
  }

  const activeVersion = await pool.query('SELECT active_catalog_version FROM skill_catalog_state WHERE singleton_id = 1');
  catalogVersion = activeVersion.rows[0]?.active_catalog_version;
  assert.ok(catalogVersion, 'active catalog version snapshot must exist');
  const skills = await pool.query(
    `SELECT skill_id, node_type FROM skill_catalog_node_types
     WHERE catalog_version = $1 AND node_type = ANY($2::varchar[])
     ORDER BY skill_id`,
    [catalogVersion, Object.keys(xpAwardByNodeType)],
  );
  catalogSkills = skills.rows;
  for (const nodeType of Object.keys(xpAwardByNodeType)) {
    assert.ok(catalogSkills.some((skill) => skill.node_type === nodeType), `test snapshot should include ${nodeType}`);
  }

  // 只清理由本測試專用 email 前綴標記的舊 fixture，支援前次執行中斷後重跑。
  await pool.query(
    `DELETE FROM xp_ledger AS ledger USING xp_outbox AS event, users AS member
     WHERE ledger.event_id = event.event_id AND event.user_id = member.id
       AND member.email_normalized LIKE $1`,
    [staleFixtureEmailPattern],
  );
  await pool.query(
    `DELETE FROM xp_outbox AS event USING users AS member
     WHERE event.user_id = member.id AND member.email_normalized LIKE $1`,
    [staleFixtureEmailPattern],
  );
  await pool.query('DELETE FROM users WHERE email_normalized LIKE $1', [staleFixtureEmailPattern]);

  await pool.query(`
    DROP TRIGGER IF EXISTS xp_worker_test_ledger_failpoint ON xp_ledger;
    DROP TRIGGER IF EXISTS xp_worker_test_outbox_failpoint ON xp_outbox;
    DROP FUNCTION IF EXISTS xp_worker_test_failpoint();
    DROP TABLE IF EXISTS xp_worker_test_failpoints;
    CREATE TABLE xp_worker_test_failpoints (
      event_id UUID PRIMARY KEY,
      action VARCHAR(32) NOT NULL CHECK (action IN ('ledger_insert', 'outbox_complete', 'failure_report'))
    );
    CREATE FUNCTION xp_worker_test_failpoint() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE action_name text;
    BEGIN
      SELECT action INTO action_name FROM xp_worker_test_failpoints WHERE event_id = NEW.event_id;
      IF TG_TABLE_NAME = 'xp_ledger' AND TG_OP = 'INSERT' AND action_name = 'ledger_insert' THEN
        RAISE EXCEPTION 'D-01 integration failpoint: ledger insert' USING ERRCODE = 'P0001';
      END IF;
      IF TG_TABLE_NAME = 'xp_outbox' AND TG_OP = 'UPDATE' AND to_jsonb(NEW)->>'status' = 'completed' AND action_name = 'outbox_complete' THEN
        RAISE EXCEPTION 'D-01 integration failpoint: outbox completion' USING ERRCODE = 'P0001';
      END IF;
      IF TG_TABLE_NAME = 'xp_outbox' AND TG_OP = 'UPDATE' AND to_jsonb(NEW)->>'status' IN ('pending', 'failed') AND action_name = 'failure_report' THEN
        RAISE EXCEPTION 'D-01 integration failpoint: failure report' USING ERRCODE = 'P0001';
      END IF;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER xp_worker_test_ledger_failpoint
      BEFORE INSERT ON xp_ledger FOR EACH ROW EXECUTE FUNCTION xp_worker_test_failpoint();
    CREATE TRIGGER xp_worker_test_outbox_failpoint
      BEFORE UPDATE OF status ON xp_outbox FOR EACH ROW EXECUTE FUNCTION xp_worker_test_failpoint();
  `);
});

after(async () => {
  for (const fixture of fixtures.values()) {
    await pool.query('DELETE FROM xp_worker_test_failpoints WHERE event_id = $1', [fixture.eventId]).catch(() => {});
    await pool.query('DELETE FROM xp_ledger WHERE event_id = $1', [fixture.eventId]).catch(() => {});
    await pool.query('DELETE FROM xp_outbox WHERE event_id = $1', [fixture.eventId]).catch(() => {});
    await pool.query('DELETE FROM users WHERE id = $1', [fixture.userId]).catch(() => {});
  }
  await pool.query('DROP TRIGGER IF EXISTS xp_worker_test_ledger_failpoint ON xp_ledger').catch(() => {});
  await pool.query('DROP TRIGGER IF EXISTS xp_worker_test_outbox_failpoint ON xp_outbox').catch(() => {});
  await pool.query('DROP FUNCTION IF EXISTS xp_worker_test_failpoint()').catch(() => {});
  await pool.query('DROP TABLE IF EXISTS xp_worker_test_failpoints').catch(() => {});
  await closePool();
});

test('PostgreSQL persists awards by versioned node_type and duplicate processing creates one ledger row', async () => {
  for (const skill of catalogSkills.filter((row, index, all) => all.findIndex((entry) => entry.node_type === row.node_type) === index)) {
    const fixture = await createFixture({ skillId: skill.skill_id });
    const [claimed] = await claimXpOutboxEvents(pool);
    assert.equal(claimed.eventId, fixture.eventId);
    assert.equal((await runXpOutboxBatch(pool)).length, 0, 'claimed event is not claimed again while its lease is active');
    const processed = await processXpOutboxEvent(pool, claimed);
    const expectedAmount = xpAwardByNodeType[skill.node_type];
    assert.deepEqual(processed, { status: 'completed', amount: expectedAmount });
    assert.equal((await eventRow(fixture.eventId)).status, 'completed');
    assert.deepEqual(await ledgerRows(fixture.eventId), [{
      user_id: fixture.userId,
      amount: expectedAmount,
      reason: 'skill.first_pass',
    }]);
    const xpBalance = await pool.query(
      'SELECT COALESCE(SUM(amount), 0)::text AS total_xp FROM xp_ledger WHERE user_id = $1',
      [fixture.userId],
    );
    const profile = await pool.query('SELECT level FROM member_profiles WHERE user_id = $1', [fixture.userId]);
    assert.equal(profile.rows[0]?.level, getMemberLevel(xpBalance.rows[0].total_xp));
    const earnedAchievement = await pool.query(
      `SELECT source_type, source_id, rule_version
       FROM member_achievements
       WHERE user_id = $1 AND achievement_id = 'first-steps'`,
      [fixture.userId],
    );
    assert.deepEqual(earnedAchievement.rows, [{
      source_type: 'xp_ledger',
      source_id: fixture.eventId,
      rule_version: 1,
    }]);
    assert.deepEqual(await processXpOutboxEvent(pool, claimed), { status: 'already_completed' });
    assert.equal((await ledgerRows(fixture.eventId)).length, 1);
    const awardCount = await pool.query(
      "SELECT count(*)::int AS count FROM member_achievements WHERE user_id = $1 AND achievement_id = 'first-steps'",
      [fixture.userId],
    );
    assert.equal(awardCount.rows[0].count, 1);
  }
});

test('concurrent XP awards for one member serialize level updates against the final ledger balance', async () => {
  const lessonSkill = catalogSkills.find((row) => row.node_type === 'lesson');
  const challengeSkill = catalogSkills.find((row) => row.node_type === 'unit-challenge');
  const firstFixture = await createFixture({ skillId: lessonSkill.skill_id });
  const secondFixture = await createFixture({ userId: firstFixture.userId, skillId: challengeSkill.skill_id });
  const claims = await Promise.all([claimXpOutboxEvents(pool), claimXpOutboxEvents(pool)]);
  const claimed = claims.flat();
  assert.deepEqual(new Set(claimed.map((event) => event.eventId)), new Set([firstFixture.eventId, secondFixture.eventId]));

  const results = await Promise.all(claimed.map((event) => processXpOutboxEvent(pool, event)));
  assert.ok(results.every((result) => result.status === 'completed'));
  assert.deepEqual(results.map((result) => result.amount).sort((a, b) => a - b), [100, 150]);
  const balance = await pool.query(
    'SELECT COALESCE(SUM(amount), 0)::text AS total_xp FROM xp_ledger WHERE user_id = $1',
    [firstFixture.userId],
  );
  const profile = await pool.query('SELECT level FROM member_profiles WHERE user_id = $1', [firstFixture.userId]);
  assert.equal(balance.rows[0].total_xp, '250');
  assert.equal(profile.rows[0].level, getMemberLevel(balance.rows[0].total_xp));
  assert.equal(profile.rows[0].level, 4);
});

test('two independent PostgreSQL transactions cannot claim the same event', async () => {
  const fixture = await createFixture();
  const [first, second] = await Promise.all([claimXpOutboxEvents(pool), claimXpOutboxEvents(pool)]);
  const matching = [...first, ...second].filter((event) => event.eventId === fixture.eventId);
  assert.equal(matching.length, 1);
  assert.ok(matching[0].leaseToken);
  assert.equal((await eventRow(fixture.eventId)).attempts, 1);
});

test('expired lease can be reclaimed and the old token is fenced from XP writes', async () => {
  const fixture = await createFixture();
  const [oldLease] = await claimXpOutboxEvents(pool);
  await pool.query('UPDATE xp_outbox SET lease_expires_at = now() - interval \'1 second\' WHERE event_id = $1', [fixture.eventId]);
  const [newLease] = await claimXpOutboxEvents(pool);
  assert.notEqual(newLease.leaseToken, oldLease.leaseToken);
  assert.equal(newLease.attempts, 2);
  assert.deepEqual(await processXpOutboxEvent(pool, oldLease), { status: 'lease_lost' });
  assert.deepEqual(await ledgerRows(fixture.eventId), []);
  assert.equal((await processXpOutboxEvent(pool, newLease)).status, 'completed');
  assert.equal((await ledgerRows(fixture.eventId)).length, 1);
});

test('ledger insert failure rolls back the transaction and does not complete the event', async () => {
  const fixture = await createFixture();
  await setFailpoint(fixture.eventId, 'ledger_insert');
  const result = await runXpOutboxBatch(pool);
  assert.equal(result[0].status, 'retry_scheduled');
  assert.deepEqual(await ledgerRows(fixture.eventId), []);
  const row = await eventRow(fixture.eventId);
  assert.equal(row.status, 'pending');
  assert.equal(row.attempts, 1);
  assert.equal(row.last_error_code, 'P0001');
  assert.ok(row.last_failed_at);
});

test('outbox completion failure rolls back a successful ledger insert', async () => {
  const fixture = await createFixture();
  await setFailpoint(fixture.eventId, 'outbox_complete');
  const result = await runXpOutboxBatch(pool);
  assert.equal(result[0].status, 'retry_scheduled');
  assert.deepEqual(await ledgerRows(fixture.eventId), []);
  const awards = await pool.query('SELECT achievement_id FROM member_achievements WHERE user_id = $1', [fixture.userId]);
  assert.deepEqual(awards.rows, []);
  const row = await eventRow(fixture.eventId);
  assert.equal(row.status, 'pending');
  assert.equal(row.amount, null);
});

test('versioned classification missing from the snapshot is permanently failed without an award', async () => {
  const fixture = await createFixture({ version: catalogVersion + 1000 });
  const result = await runXpOutboxBatch(pool);
  assert.equal(result[0].status, 'failed');
  assert.deepEqual(await ledgerRows(fixture.eventId), []);
  const row = await eventRow(fixture.eventId);
  assert.equal(row.status, 'failed');
  assert.equal(row.last_error_code, 'CATALOG_SNAPSHOT_NOT_FOUND');
  assert.ok(row.terminal_at);
});

test('retry delays are stored in PostgreSQL and the fifth attempt becomes terminal', async () => {
  const fixture = await createFixture();
  const delays = [30, 60, 120, 300];
  for (let attempt = 1; attempt <= 5; attempt++) {
    const [claimed] = await claimXpOutboxEvents(pool);
    assert.equal(claimed.attempts, attempt);
    assert.equal(await failXpOutboxEvent(pool, claimed, Object.assign(new Error('temporary'), { code: '08006' })), true);
    const row = await eventRow(fixture.eventId);
    if (attempt < 5) {
      assert.equal(row.status, 'pending');
      const remaining = (row.available_at.getTime() - Date.now()) / 1000;
      assert.ok(remaining > delays[attempt - 1] - 2 && remaining <= delays[attempt - 1]);
      await pool.query('UPDATE xp_outbox SET available_at = now() WHERE event_id = $1', [fixture.eventId]);
    } else {
      assert.equal(row.status, 'failed');
      assert.ok(row.terminal_at);
      assert.equal(row.attempts, 5);
    }
  }
  assert.deepEqual(await claimXpOutboxEvents(pool), []);
});

test('failure-report SQL outage is recovered after an exhausted lease expires', async () => {
  const fixture = await createFixture({ eventType: 'unsupported.event', attempts: 4 });
  await setFailpoint(fixture.eventId, 'failure_report');
  const failedBatch = await runXpOutboxBatch(pool);
  assert.equal(failedBatch[0].status, 'failure_report_error');
  assert.equal((await eventRow(fixture.eventId)).status, 'processing');
  await removeFailpoint(fixture.eventId);
  await pool.query('UPDATE xp_outbox SET lease_expires_at = now() - interval \'1 second\' WHERE event_id = $1', [fixture.eventId]);
  assert.deepEqual(await claimXpOutboxEvents(pool), []);
  const row = await eventRow(fixture.eventId);
  assert.equal(row.status, 'failed');
  assert.equal(row.attempts, 5);
  assert.equal(row.last_error_code, 'MAX_ATTEMPTS_LEASE_EXPIRED');
  assert.ok(row.terminal_at);
});
