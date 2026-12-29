import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import 'dotenv/config';
import { grantEligibleAchievements, listMemberAchievements } from '../src/services/achievement-service.js';
import { recordSkillCompletion } from '../src/services/progress-service.js';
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

async function createMember(database) {
  const user = await database.query(
    `INSERT INTO users(email_normalized, password_hash, email_verified_at)
     VALUES ($1, 'test-only-hash', now()) RETURNING id::text AS id`,
    [`xp-worker-d01-${randomUUID()}@example.test`],
  );
  return user.rows[0].id;
}

async function createFixture({ userId, skillId, eventType = 'skill.first_pass', version = catalogVersion, attempts = 0 } = {}) {
  userId ??= await createMember(pool);
  const attemptId = randomUUID();
  const eventId = randomUUID();
  const actualSkillId = skillId ?? catalogSkills[0].skill_id;
  const fixture = { eventId, userId, attemptId, skillId: actualSkillId };
  fixtures.set(eventId, fixture);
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
  return fixture;
}

async function eventRow(eventId) {
  const result = await pool.query(
    `SELECT status, attempts, amount, lease_token::text AS lease_token,
            lease_expires_at, available_at, last_failed_at, last_error_code,
            last_error, terminal_at,
            EXTRACT(EPOCH FROM (available_at - last_failed_at))::double precision AS retry_delay_seconds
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
    DROP TRIGGER IF EXISTS xp_worker_test_achievement_failpoint ON member_achievements;
    DROP FUNCTION IF EXISTS xp_worker_test_failpoint();
    DROP TABLE IF EXISTS xp_worker_test_failpoints;
    CREATE TABLE xp_worker_test_failpoints (
      event_id UUID PRIMARY KEY,
      action VARCHAR(32) NOT NULL CHECK (action IN ('ledger_insert', 'outbox_complete', 'failure_report', 'achievement_insert'))
    );
    CREATE FUNCTION xp_worker_test_failpoint() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE action_name text;
    BEGIN
      IF TG_TABLE_NAME = 'member_achievements' THEN
        IF NEW.source_type = 'xp_ledger' AND EXISTS (
          SELECT 1 FROM xp_worker_test_failpoints
          WHERE event_id::text = NEW.source_id AND action = 'achievement_insert'
        ) THEN
          RAISE EXCEPTION 'D-05 integration failpoint: achievement insert' USING ERRCODE = 'P0001';
        END IF;
        RETURN NEW;
      END IF;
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
    CREATE TRIGGER xp_worker_test_achievement_failpoint
      BEFORE INSERT ON member_achievements FOR EACH ROW EXECUTE FUNCTION xp_worker_test_failpoint();
  `);
});

after(async () => {
  for (const fixture of fixtures.values()) {
    await pool.query('DELETE FROM xp_worker_test_failpoints WHERE event_id = $1', [fixture.eventId]).catch(() => {});
    await pool.query('DELETE FROM xp_ledger WHERE event_id = $1', [fixture.eventId]).catch(() => {});
    await pool.query('DELETE FROM xp_outbox WHERE event_id = $1', [fixture.eventId]).catch(() => {});
  }
  for (const userId of new Set([...fixtures.values()].map((fixture) => fixture.userId))) {
    await pool.query('DELETE FROM users WHERE id = $1', [userId]).catch(() => {});
  }
  await pool.query('DROP TRIGGER IF EXISTS xp_worker_test_ledger_failpoint ON xp_ledger').catch(() => {});
  await pool.query('DROP TRIGGER IF EXISTS xp_worker_test_outbox_failpoint ON xp_outbox').catch(() => {});
  await pool.query('DROP TRIGGER IF EXISTS xp_worker_test_achievement_failpoint ON member_achievements').catch(() => {});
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
  assert.equal(profile.rows[0].level, 2);
});

test('two independent PostgreSQL transactions cannot claim the same event', async () => {
  const fixture = await createFixture();
  const [first, second] = await Promise.all([claimXpOutboxEvents(pool), claimXpOutboxEvents(pool)]);
  const matching = [...first, ...second].filter((event) => event.eventId === fixture.eventId);
  assert.equal(matching.length, 1);
  assert.ok(matching[0].leaseToken);
  assert.equal((await eventRow(fixture.eventId)).attempts, 1);
});

test('immediate API processing and Worker polling post a single award', async () => {
  const fixture = await createFixture();
  const results = (await Promise.all([
    runXpOutboxBatch(pool, fixture.eventId),
    runXpOutboxBatch(pool),
  ])).flat().filter((result) => result.eventId === fixture.eventId);
  assert.equal(results.length, 1);
  assert.equal(results[0].status, 'completed');
  assert.equal((await eventRow(fixture.eventId)).attempts, 1);
  const ledger = await pool.query('SELECT amount FROM xp_ledger WHERE event_id = $1', [fixture.eventId]);
  assert.equal(ledger.rowCount, 1);
});

test('Worker retries an award after immediate API processing fails', async () => {
  const fixture = await createFixture();
  await setFailpoint(fixture.eventId, 'ledger_insert');
  const [immediate] = await runXpOutboxBatch(pool, fixture.eventId);
  assert.equal(immediate.status, 'retry_scheduled');
  assert.deepEqual(await ledgerRows(fixture.eventId), []);
  await removeFailpoint(fixture.eventId);
  await pool.query('UPDATE xp_outbox SET available_at = now() WHERE event_id = $1', [fixture.eventId]);
  const [worker] = await runXpOutboxBatch(pool);
  assert.equal(worker.eventId, fixture.eventId);
  assert.equal(worker.status, 'completed');
  assert.equal((await eventRow(fixture.eventId)).attempts, 2);
  assert.equal((await ledgerRows(fixture.eventId)).length, 1);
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
    assert.equal(row.attempts, attempt);
    assert.equal(row.lease_token, null);
    assert.equal(row.lease_expires_at, null);
    if (attempt < 5) {
      assert.equal(row.status, 'pending');
      assert.equal(row.retry_delay_seconds, delays[attempt - 1]);
      assert.equal(row.terminal_at, null);
      assert.deepEqual(await claimXpOutboxEvents(pool), []);
      await pool.query('UPDATE xp_outbox SET available_at = now() WHERE event_id = $1', [fixture.eventId]);
    } else {
      assert.equal(row.status, 'failed');
      assert.ok(row.terminal_at);
      assert.equal(row.retry_delay_seconds, 0);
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

async function seedPostedXp(fixture, amount) {
  await pool.query(
    `UPDATE xp_outbox SET status = 'completed', processed_at = now(), amount = $2 WHERE event_id = $1`,
    [fixture.eventId, amount],
  );
  await pool.query(
    `INSERT INTO xp_ledger(event_id, user_id, amount, reason)
     VALUES ($1, $2, $3, 'skill.first_pass')`,
    [fixture.eventId, fixture.userId, amount],
  );
}

async function earnedIds(database, userId) {
  return (await listMemberAchievements(database, userId))
    .filter((item) => item.status === 'earned')
    .map((item) => item.id);
}

test('D-05 awards all posted XP thresholds and preserves the first award under concurrent re-evaluation', async () => {
  const lesson = catalogSkills.find((skill) => skill.node_type === 'lesson');
  const first = await createFixture({ skillId: lesson.skill_id });
  await seedPostedXp(first, 99);
  const pending = await createFixture({ userId: first.userId, skillId: lesson.skill_id });
  const source = { userId: first.userId, sourceType: 'xp_ledger', sourceId: first.eventId };
  assert.deepEqual(await grantEligibleAchievements(pool, source), []);
  const [claimed] = await claimXpOutboxEvents(pool);
  assert.equal(claimed.eventId, pending.eventId);
  assert.deepEqual(await grantEligibleAchievements(pool, source), []);

  assert.equal(await failXpOutboxEvent(pool, claimed, { code: '22000' }), true);
  const crossing = await createFixture({ userId: first.userId, skillId: lesson.skill_id });
  await seedPostedXp(crossing, 601);
  source.sourceId = crossing.eventId;
  const results = await Promise.all([
    grantEligibleAchievements(pool, source),
    grantEligibleAchievements(pool, source),
  ]);
  assert.deepEqual(results.flat().map((row) => row.achievementId).sort(), ['exploration-start', 'first-steps', 'keep-improving']);
  const original = await listMemberAchievements(pool, first.userId);
  const other = await createFixture({ skillId: lesson.skill_id });
  assert.deepEqual(await earnedIds(pool, other.userId), []);

  const [otherEvent] = await claimXpOutboxEvents(pool);
  assert.equal(otherEvent.eventId, other.eventId);
  await processXpOutboxEvent(pool, otherEvent);
  assert.deepEqual(await earnedIds(pool, other.userId), ['first-steps']);
  const more = await createFixture({ userId: first.userId, skillId: lesson.skill_id });
  await seedPostedXp(more, 1);
  assert.deepEqual(await grantEligibleAchievements(pool, { ...source, sourceId: more.eventId }), []);
  assert.deepEqual(await listMemberAchievements(pool, first.userId), original);
  const above = await createFixture();
  await seedPostedXp(above, 701);
  await grantEligibleAchievements(pool, { userId: above.userId, sourceType: 'xp_ledger', sourceId: above.eventId });
  assert.deepEqual(await earnedIds(pool, above.userId), ['first-steps', 'exploration-start', 'keep-improving']);
});

test('D05-E06 posted 699 XP leaves the 700 XP award locked', async () => {
  const fixture = await createFixture();
  await seedPostedXp(fixture, 699);
  const awards = await grantEligibleAchievements(pool, {
    userId: fixture.userId, sourceType: 'xp_ledger', sourceId: fixture.eventId,
  });
  assert.deepEqual(awards.map(({ achievementId }) => achievementId).sort(), ['exploration-start', 'first-steps']);
  const items = await listMemberAchievements(pool, fixture.userId);
  const next = items.find(({ id }) => id === 'keep-improving');
  assert.equal(next.criterion.threshold, 700);
  assert.equal(next.status, 'locked');
  assert.equal(next.earnedAt, null);
});

test('D-05 skill awards count distinct passed skills at 5', async () => {
  const client = await pool.connect();
  async function complete(userId, skillId, passed = true) {
    const attemptId = randomUUID();
    await client.query(
      `INSERT INTO quiz_attempts(id, user_id, skill_id, skill_title_snapshot, catalog_version,
                                 status, total_questions, correct_count, passed, completed_at)
       VALUES ($1, $2, $3, $3, $4, 'completed', 5, $5, $6, now())`,
      [attemptId, userId, skillId, catalogVersion, passed ? 5 : 0, passed],
    );
    return recordSkillCompletion(client, { userId, skillId, attemptId });
  }
  let userId;
  try {
    await client.query('BEGIN');
    userId = await createMember(client);
    assert.ok(catalogSkills.length >= 11, 'test snapshot needs 11 distinct skills');
    await assert.rejects(complete(userId, catalogSkills[0].skill_id, false), {
      code: 'SKILL_COMPLETION_REQUIRES_PASSED_ATTEMPT',
    });
    assert.deepEqual(await earnedIds(client, userId), []);

    const expected = [];
    const byCount = new Map([[5, 'steady-growth']]);
    const lessons = catalogSkills.filter(({ node_type }) => node_type === 'lesson');
    for (const [index, { skill_id: skillId }] of lessons.slice(0, 11).entries()) {
      assert.equal((await complete(userId, skillId)).newlyCompleted, true);
      const award = byCount.get(index + 1);
      if (award) expected.push(award);
      assert.equal((await complete(userId, skillId)).newlyCompleted, false);
      assert.deepEqual(await earnedIds(client, userId), expected);
    }
    const final = catalogSkills.find(({ node_type }) => node_type === 'final-challenge');
    await complete(userId, final.skill_id);
    assert.deepEqual(await earnedIds(client, userId), ['steady-growth', 'skill-adventurer']);

    const eventId = randomUUID();
    await client.query(
      `INSERT INTO xp_outbox (event_id, user_id, source_type, source_id, event_type, amount, status)
       VALUES ($1, $2, 'quiz_attempt', $1::uuid::text, 'skill.first_pass', 14749, 'completed')`,
      [eventId, userId],
    );
    await client.query(
      `INSERT INTO xp_ledger (event_id, user_id, amount, reason)
       VALUES ($1, $2, 14749, 'skill.first_pass')`, [eventId, userId],
    );
    const source = { userId, sourceType: 'xp_ledger', sourceId: eventId };
    const { rows: remaining } = await client.query(
      `SELECT skill.id FROM skills AS skill
       JOIN skill_categories AS category ON category.id = skill.category_id AND category.active
       WHERE skill.active AND NOT EXISTS (
         SELECT 1 FROM user_skill_completions WHERE user_id = $1 AND skill_id = skill.id
       )`, [userId],
    );
    assert.ok(remaining.length > 0);
    for (const { id } of remaining) await complete(userId, id);
    assert.ok(!(await earnedIds(client, userId)).includes('skill-tree-complete'));
    await client.query('UPDATE xp_ledger SET amount = 14750 WHERE event_id = $1', [eventId]);
    assert.deepEqual(await grantEligibleAchievements(client, source).then(
      (awards) => awards.map(({ achievementId }) => achievementId),
    ), ['skill-tree-complete']);
    assert.deepEqual(await grantEligibleAchievements(client, source), []);

    await client.query(
      `INSERT INTO member_achievements (user_id, achievement_id, source_type, source_id, rule_version)
       VALUES ($1, 'learning-beginner', 'xp_ledger', $2, 1)`, [userId, eventId],
    );
    const items = await listMemberAchievements(client, userId);
    assert.equal(items.length, 11);
    assert.equal(items.at(-1).id, 'learning-beginner');
    assert.equal(items.at(-1).status, 'earned');
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }
  assert.deepEqual(await earnedIds(pool, userId), []);
});

test('D-05 achievement insert failure rolls back XP and a retry persists one award', async () => {
  const fixture = await createFixture();
  await setFailpoint(fixture.eventId, 'achievement_insert');
  assert.equal((await runXpOutboxBatch(pool))[0].status, 'retry_scheduled');
  assert.deepEqual(await ledgerRows(fixture.eventId), []);
  assert.deepEqual(await earnedIds(pool, fixture.userId), []);
  assert.equal((await eventRow(fixture.eventId)).status, 'pending');
  await removeFailpoint(fixture.eventId);
  await pool.query('UPDATE xp_outbox SET available_at = now() WHERE event_id = $1', [fixture.eventId]);
  assert.equal((await runXpOutboxBatch(pool))[0].status, 'completed');
  assert.deepEqual(await runXpOutboxBatch(pool), []);
  assert.equal((await ledgerRows(fixture.eventId)).length, 1);
  assert.deepEqual(await earnedIds(pool, fixture.userId), ['first-steps']);
});

test('D-05 concurrent XP events cannot leave a reached threshold locked', { timeout: 10000 }, async () => {
  const lesson = catalogSkills.find((skill) => skill.node_type === 'lesson');
  const initial = await createFixture({ skillId: lesson.skill_id });
  await seedPostedXp(initial, 500);
  await grantEligibleAchievements(pool, { userId: initial.userId, sourceType: 'xp_ledger', sourceId: initial.eventId });
  const claimed = [];
  for (let index = 0; index < 2; index++) {
    const fixture = await createFixture({ userId: initial.userId, skillId: lesson.skill_id });
    const [event] = await claimXpOutboxEvents(pool);
    assert.equal(event.eventId, fixture.eventId);
    claimed.push(event);
  }

  // Pause the first ACK so both evaluations can finish before either commit.
  // Release after a bounded interval so member-level serialization can also pass.
  const { promise: beforeAck, resolve: releaseAck } = Promise.withResolvers();
  let readyToAck = 0;
  const timer = setTimeout(releaseAck, 2000);
  const coordinatedPool = {
    async connect() {
      const client = await pool.connect();
      return {
        async query(sql, parameters) {
          if (sql.includes("SET status = 'completed'")) {
            if (++readyToAck === 2) releaseAck();
            await beforeAck;
          }
          return client.query(sql, parameters);
        },
        release: (error) => client.release(error),
      };
    },
  };
  try {
    const results = await Promise.allSettled(claimed.map((event) => processXpOutboxEvent(coordinatedPool, event)));
    assert.deepEqual(results, claimed.map(() => ({ status: 'fulfilled', value: { status: 'completed', amount: 100 } })));
  } finally {
    clearTimeout(timer);
  }
  const total = await pool.query('SELECT sum(amount)::int AS total FROM xp_ledger WHERE user_id = $1', [initial.userId]);
  assert.equal(total.rows[0].total, 700);
  assert.deepEqual(await earnedIds(pool, initial.userId), ['first-steps', 'exploration-start', 'keep-improving']);
});
