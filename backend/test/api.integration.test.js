import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { pool, closePool } from '../src/db/pool.js';
import { hashPassword } from '../src/lib/password.js';
import { hashRateLimitSubject } from '../src/services/auth-rate-limit.js';
import { digestEmailCode } from '../src/services/email-code.js';
import { listPublishedQuestionsForSkill, getPublishedQuestionCoverage } from '../src/services/question-bank.js';
import { recordSkillCompletion } from '../src/services/progress-service.js';
import { enqueueSkillFirstPassXpEvent } from '../src/services/xp-outbox.js';

const tag = randomUUID().replaceAll('-', '').slice(0, 16);
const password = 'SkillTree9';
const resetCode = '004219';
const appOrigin = 'http://localhost:5173';
const fixtures = { userIds: [], memberEmails: [], adminId: null, ownerId: null, categoryId: `it-${tag}`, skillId: `it-${tag}`, extraSkillIds: [] };
let activeCatalogVersion;
let server;
let baseUrl;
let member;
let otherMember;
let admin;
let memberCookie;
let adminCookie;

async function createMember(label) {
  const email = `it-${label}-${tag}@example.test`;
  const nickname = `T${label}_${tag.slice(0, 4)}`;
  const passwordHash = await hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users(email_normalized, password_hash, email_verified_at)
     VALUES ($1, $2, now()) RETURNING id::text AS id`,
    [email, passwordHash],
  );
  const id = result.rows[0].id;
  fixtures.userIds.push(id);
  fixtures.memberEmails.push(email);
  await pool.query(
    `INSERT INTO member_profiles(user_id, nickname, route, onboarding_completed)
     VALUES ($1, $2, 'beginner', false)`,
    [id, nickname],
  );
  return { id, email, nickname };
}

async function createQuestion(prompt, { skillId = fixtures.skillId, demo = false, published = true, active = true, deleted = false } = {}) {
  const result = await pool.query(
    `INSERT INTO questions(
       skill_id, prompt, choices, correct_choice, answer_mode, correct_choices,
       choice_explanations, explanation, active, is_demo, difficulty, status, deleted_at
     ) VALUES ($1, $2, '["A","B","C"]'::jsonb, 0, 'single', '[0]'::jsonb,
               '["Correct","Incorrect","Incorrect"]'::jsonb, 'Explanation', $3, $4,
               'beginner', $5, CASE WHEN $6 THEN now() ELSE NULL END)
     RETURNING id::text AS id`,
    [skillId, prompt, active, demo, published ? 'published' : 'draft', deleted],
  );
  return result.rows[0].id;
}

function cookieFrom(response, name) {
  const cookies = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : [response.headers.get('set-cookie')].filter(Boolean);
  const header = cookies.find((value) => value.startsWith(`${name}=`));
  assert.ok(header, `Expected ${name} cookie`);
  return header.split(';', 1)[0];
}

async function loginMember(account) {
  const response = await api('/api/auth/login', {
    method: 'POST', origin: appOrigin, body: { email: account.email, password },
  });
  assert.equal(response.status, 200);
  return cookieFrom(response, 'sid');
}

async function createFinalizeSkill(index) {
  const skillId = `${fixtures.skillId}-finalize-${index}`;
  await pool.query(
    `INSERT INTO skills(id, category_id, unit_id, title, catalog_version, sort_order)
     VALUES ($1, $2, '01', $1, $3, $4)`,
    [skillId, fixtures.categoryId, activeCatalogVersion, index + 1],
  );
  fixtures.extraSkillIds.push(skillId);
  for (let question = 1; question <= 5; question++) {
    await createQuestion(`${skillId} question ${question}`, { skillId });
  }
  return skillId;
}

async function prepareFinalize(cookie, skillId) {
  const response = await api('/api/quizzes/attempts', {
    method: 'POST', cookie, origin: appOrigin, body: { skillId },
    headers: { 'Idempotency-Key': randomUUID() },
  });
  assert.equal(response.status, 201);
  const { data: { attemptId } } = await response.json();
  const answered = await pool.query(
    `UPDATE quiz_attempt_questions
     SET selected_choices = correct_choices_snapshot, answered_at = now()
     WHERE attempt_id = $1`,
    [attemptId],
  );
  assert.equal(answered.rowCount, 5);
  return attemptId;
}

function finalize(cookie, attemptId) {
  return api(`/api/quizzes/attempts/${attemptId}/complete`, { method: 'POST', cookie, origin: appOrigin });
}

async function finalizeState(userId) {
  const result = await pool.query(
    `SELECT
       (SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.id), '[]') FROM quiz_attempts a WHERE a.user_id = $1) AS attempts,
       (SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.attempt_id, q.ordinal), '[]')
        FROM quiz_attempt_questions q JOIN quiz_attempts a ON a.id = q.attempt_id WHERE a.user_id = $1) AS answers,
       (SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.skill_id), '[]') FROM user_skill_completions c WHERE c.user_id = $1) AS completions,
       (SELECT revision::text FROM user_progress_revisions WHERE user_id = $1) AS revision,
       (SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.source_id), '[]') FROM xp_outbox o WHERE o.user_id = $1) AS events,
       (SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.achievement_id), '[]') FROM member_achievements m WHERE m.user_id = $1) AS awards,
       (SELECT coalesce(jsonb_agg(activity_id ORDER BY activity_id), '[]') FROM user_learning_activity_history WHERE user_id = $1) AS history`,
    [userId],
  );
  return result.rows[0];
}

async function finalizeConcurrently(userId, cookie, attemptIds) {
  const blocker = await pool.connect();
  let requests = [];
  try {
    await blocker.query('BEGIN');
    const { rows: [{ pid }] } = await blocker.query('SELECT pg_backend_pid() AS pid');
    await blocker.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
    requests = attemptIds.map((id) => finalize(cookie, id));
    const settled = Promise.allSettled(requests);

    // Count the lock chain, because the second contender may wait behind the first.
    const deadline = Date.now() + 5000;
    let waiting = 0;
    while (waiting < attemptIds.length && Date.now() < deadline) {
      const result = await pool.query(
        `WITH RECURSIVE blocked(pid) AS (
           SELECT $1::integer
           UNION
           SELECT a.pid FROM pg_stat_activity a JOIN blocked b ON b.pid = ANY(pg_blocking_pids(a.pid))
           WHERE a.datname = current_database() AND a.wait_event_type = 'Lock' AND a.query LIKE '%FROM users%'
         )
         SELECT count(*)::int - 1 AS waiting FROM blocked`,
        [pid],
      );
      waiting = result.rows[0].waiting;
      if (waiting < attemptIds.length) await delay(25);
    }
    assert.equal(waiting, attemptIds.length, 'both finalize transactions must wait on the member lock chain');
    await blocker.query('COMMIT');
    await settled;
    return await Promise.all(requests);
  } finally {
    await blocker.query('ROLLBACK').finally(() => blocker.release());
    await Promise.allSettled(requests);
  }
}

async function withFinalizeFailpoint(table, userId, operation) {
  const name = `d05_finalize_${tag}`;
  assert.match(userId, /^[1-9]\d*$/u);
  await pool.query(`
    CREATE FUNCTION ${name}() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      RAISE EXCEPTION 'D-05 finalize integration failpoint' USING ERRCODE = 'P0001';
    END;
    $$;
    CREATE TRIGGER ${name} BEFORE INSERT ON ${table} FOR EACH ROW
      WHEN (NEW.user_id = ${userId}) EXECUTE FUNCTION ${name}();
  `);
  try {
    await operation();
  } finally {
    await pool.query(`DROP TRIGGER ${name} ON ${table}; DROP FUNCTION ${name}();`);
  }
}

async function api(path, { method = 'GET', body, cookie, origin, headers: extraHeaders } = {}) {
  const headers = new Headers(extraHeaders);
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  if (cookie) headers.set('Cookie', cookie);
  if (origin) headers.set('Origin', origin);
  return fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

test('D-05 Phase E finalize and achievement API', async (t) => {
  const single = await createMember('d05a');
  const crossing = await createMember('d05b');
  const singleCookie = await loginMember(single);
  const crossingCookie = await loginMember(crossing);

  await t.test('D05-E01 serializes repeated finalize and never awards a retake twice', async () => {
    const attemptId = await prepareFinalize(singleCookie, fixtures.skillId);
    const responses = await finalizeConcurrently(single.id, singleCookie, [attemptId, attemptId]);
    assert.deepEqual(responses.map(({ status }) => status), [200, 200]);
    const [first, repeated] = await Promise.all(responses.map((response) => response.json()));
    assert.equal(first.data.passed, true);
    assert.deepEqual(repeated.data, first.data);
    const beforeRetake = await finalizeState(single.id);
    const retakeId = await prepareFinalize(singleCookie, fixtures.skillId);
    const retake = await finalize(singleCookie, retakeId);
    assert.equal(retake.status, 200);
    assert.equal((await retake.json()).data.passed, true);
    const state = await finalizeState(single.id);
    assert.equal(state.revision, '1');
    assert.deepEqual(state.completions.map((row) => row.first_passed_attempt_id), [attemptId]);
    assert.deepEqual(state.events.map((row) => [row.event_type, row.source_id]), [['skill.first_pass', attemptId]]);
    assert.deepEqual(state.awards.map((row) => row.achievement_id), ['learning-beginner']);
    assert.deepEqual(state.awards, beforeRetake.awards);
    assert.deepEqual(state.history, [attemptId, retakeId].sort());
  });

  await t.test('D05-E02 awards the fifth skill when two different skills finalize concurrently', async () => {
    for (let index = 1; index <= 3; index++) {
      const skillId = await createFinalizeSkill(index);
      const response = await finalize(crossingCookie, await prepareFinalize(crossingCookie, skillId));
      assert.equal(response.status, 200);
    }
    const before = await finalizeState(crossing.id);
    assert.equal(before.revision, '3');
    assert.deepEqual(before.awards.map((row) => row.achievement_id), ['learning-beginner']);
    const fourth = await prepareFinalize(crossingCookie, await createFinalizeSkill(4));
    const fifth = await prepareFinalize(crossingCookie, await createFinalizeSkill(5));
    const responses = await finalizeConcurrently(crossing.id, crossingCookie, [fourth, fifth]);
    assert.deepEqual(responses.map(({ status }) => status), [200, 200]);
    const state = await finalizeState(crossing.id);
    assert.equal(state.revision, '5');
    assert.equal(state.completions.length, 5);
    assert.deepEqual(state.events.map((row) => row.source_id).sort(), [...before.events.map((row) => row.source_id), fourth, fifth].sort());
    assert.ok(state.events.every((row) => row.event_type === 'skill.first_pass'));
    assert.deepEqual(state.history, [...before.history, fourth, fifth].sort());
    assert.deepEqual(state.awards.map((row) => row.achievement_id), ['learning-beginner', 'steady-growth']);
    const award = state.awards[1];
    assert.ok([fourth, fifth].includes(award.source_id));
    assert.equal(award.source_type, 'skill_completion');
    assert.equal(award.rule_version, 1);
    const finalized = state.attempts.filter((row) => [fourth, fifth].includes(row.id));
    assert.equal(finalized.length, 2);
    assert.ok(finalized.every((row) => row.status === 'completed' && row.passed));
  });

  await t.test('D05-E03 rolls back finalize on award or Outbox failure and permits a clean retry', async () => {
    for (const [index, table] of ['member_achievements', 'xp_outbox'].entries()) {
      const account = await createMember(`d05r${index}`);
      const cookie = await loginMember(account);
      const attemptId = await prepareFinalize(cookie, fixtures.skillId);
      const before = await finalizeState(account.id);
      assert.equal(before.attempts[0].status, 'in_progress');
      await withFinalizeFailpoint(table, account.id, async () => {
        const response = await finalize(cookie, attemptId);
        assert.equal(response.status, 500);
        assert.equal((await response.json()).error.code, 'INTERNAL_ERROR');
        assert.deepEqual(await finalizeState(account.id), before, `rollback after ${table} insert failure`);
      });
      const retry = await finalize(cookie, attemptId);
      assert.equal(retry.status, 200);
      const state = await finalizeState(account.id);
      assert.equal(state.attempts[0].status, 'completed');
      assert.equal(state.attempts[0].passed, true);
      assert.deepEqual(state.answers, before.answers);
      assert.equal(state.revision, '1');
      assert.deepEqual(state.completions.map((row) => row.first_passed_attempt_id), [attemptId]);
      assert.deepEqual(state.events.map((row) => row.source_id), [attemptId]);
      assert.deepEqual(state.awards.map((row) => row.achievement_id), ['learning-beginner']);
      assert.deepEqual(state.history, [attemptId]);
    }
  });

  let achievementResponses;
  await t.test('D05-E04 isolates two different earned sets and ignores a supplied user ID', async () => {
    const path = '/api/progress/achievements';
    assert.equal((await api(path)).status, 401);
    achievementResponses = [];
    for (const [cookie, otherId, expected] of [
      [singleCookie, crossing.id, ['learning-beginner']],
      [crossingCookie, single.id, ['learning-beginner', 'steady-growth']],
    ]) {
      const response = await api(path, { cookie });
      assert.equal(response.status, 200);
      const payload = await response.json();
      achievementResponses.push(payload);
      assert.deepEqual(payload.data.items.filter(({ status }) => status === 'earned').map(({ id }) => id), expected);
      const spoofed = await api(`${path}?userId=${otherId}`, { cookie });
      assert.equal(spoofed.status, 200);
      assert.deepEqual(await spoofed.json(), payload);
    }
  });

  await t.test('D05-E05 returns the complete achievement contract in definition order', async () => {
    const spec = JSON.parse(await readFile(new URL('../openapi.json', import.meta.url), 'utf8'));
    const schemas = spec.components.schemas;
    const fields = [...schemas.MemberAchievementItem.required].sort();
    const criterionFields = [...schemas.AchievementCriterion.required].sort();
    for (const [index, account] of [single, crossing].entries()) {
      const { rows: expected } = await pool.query(
        `SELECT a.id, a.name, a.description, a.criterion_type, a.threshold::int, m.earned_at
         FROM achievements a LEFT JOIN member_achievements m ON m.achievement_id = a.id AND m.user_id = $1
         ORDER BY a.display_order, a.id`, [account.id],
      );
      const { success, data: { items } } = achievementResponses[index];
      assert.equal(success, true);
      assert.deepEqual(items.map(({ id }) => id), expected.map(({ id }) => id));
      for (const [position, item] of items.entries()) {
        const row = expected[position];
        assert.deepEqual(Object.keys(item).sort(), fields);
        assert.deepEqual(Object.keys(item.criterion).sort(), criterionFields);
        assert.deepEqual(item, {
          id: row.id, name: row.name, description: row.description,
          criterion: { type: row.criterion_type, threshold: row.threshold },
          status: row.earned_at ? 'earned' : 'locked',
          earnedAt: row.earned_at?.toISOString() ?? null,
        });
      }
    }
  });
});

before(async () => {
  const catalogState = await pool.query('SELECT active_catalog_version FROM skill_catalog_state WHERE singleton_id = 1');
  activeCatalogVersion = catalogState.rows[0]?.active_catalog_version;
  assert.ok(activeCatalogVersion, 'test requires an active skill catalog version');

  const categoryOrder = Math.floor(Math.random() * 2_000_000_000) + 1;
  await pool.query(
    'INSERT INTO skill_categories(id, name, sort_order) VALUES ($1, $2, $3)',
    [fixtures.categoryId, `Integration ${tag}`, categoryOrder],
  );
  await pool.query(
    'INSERT INTO skill_units(category_id, id, title, sort_order) VALUES ($1, $2, $3, 1)',
    [fixtures.categoryId, '01', `Integration ${tag}`],
  );
  await pool.query(
    `INSERT INTO skills(id, category_id, unit_id, title, catalog_version, sort_order)
     VALUES ($1, $2, '01', $3, $4, 1)`,
    [fixtures.skillId, fixtures.categoryId, `Integration ${tag}`, activeCatalogVersion],
  );

  member = await createMember('member');
  otherMember = await createMember('other');
  admin = {
    username: `it_${tag}`,
    passwordHash: await hashPassword(password),
  };
  const adminResult = await pool.query(
    `INSERT INTO admin_accounts(username, password_hash) VALUES ($1, $2) RETURNING id::text AS id`,
    [admin.username, admin.passwordHash],
  );
  fixtures.adminId = adminResult.rows[0].id;
  const ownerResult = await pool.query(
    `INSERT INTO admin_accounts(username, password_hash, role) VALUES ($1, $2, 'owner') RETURNING id::text AS id`,
    [`owner_${tag}`, admin.passwordHash],
  );
  fixtures.ownerId = ownerResult.rows[0].id;

  for (let index = 0; index < 5; index += 1) {
    await createQuestion(`Approved fixture ${tag} ${index}`);
  }
  await createQuestion(`Demo fixture ${tag}`, { demo: true });
  await createQuestion(`Draft fixture ${tag}`, { published: false });
  await createQuestion(`Deleted fixture ${tag}`, { deleted: true });
  await createQuestion(`Inactive fixture ${tag}`, { active: false });

  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeIdleConnections?.();
    });
  }

  try {
    await pool.query('DELETE FROM xp_ledger WHERE user_id = ANY($1::bigint[])', [fixtures.userIds]);
    await pool.query('DELETE FROM xp_outbox WHERE user_id = ANY($1::bigint[])', [fixtures.userIds]);
    await pool.query('DELETE FROM user_skill_completions WHERE user_id = ANY($1::bigint[]) OR skill_id = $2', [fixtures.userIds, fixtures.skillId]);
    await pool.query('DELETE FROM quiz_attempts WHERE user_id = ANY($1::bigint[]) OR skill_id = $2', [fixtures.userIds, fixtures.skillId]);
    await pool.query('DELETE FROM questions WHERE skill_id = ANY($1::text[])', [[fixtures.skillId, ...fixtures.extraSkillIds]]);
    await pool.query('DELETE FROM users WHERE id = ANY($1::bigint[])', [fixtures.userIds]);
    if (fixtures.adminId) await pool.query('DELETE FROM admin_accounts WHERE id = $1', [fixtures.adminId]);
    if (fixtures.ownerId) await pool.query('DELETE FROM admin_accounts WHERE id = $1', [fixtures.ownerId]);
    if (fixtures.extraSkillIds.length) {
      await pool.query('DELETE FROM skills WHERE id = ANY($1::text[])', [fixtures.extraSkillIds]);
    }
    await pool.query('DELETE FROM skills WHERE id = $1', [fixtures.skillId]);
    await pool.query('DELETE FROM skill_units WHERE category_id = $1', [fixtures.categoryId]);
    await pool.query('DELETE FROM skill_categories WHERE id = $1', [fixtures.categoryId]);
    const subjects = fixtures.memberEmails.map((email) => hashRateLimitSubject('member_login', email));
    subjects.push(hashRateLimitSubject('admin_login', admin?.username || ''));
    subjects.push(hashRateLimitSubject('password_reset', member?.email || ''));
    await pool.query('DELETE FROM auth_rate_limits WHERE subject_hash = ANY($1::char(64)[])', [subjects]);
  } finally {
    await closePool();
  }
});

test('Skill Tree API integration contract', async (t) => {
  await t.test('health and CORS permit the implemented PUT route', async () => {
    const openApi = await api('/api/openapi.json');
    assert.equal(openApi.status, 200);
    const spec = await openApi.json();
    assert.ok(spec.paths['/api/me/xp'].get);
    assert.ok(spec.paths['/api/progress/history']);
    assert.ok(spec.paths['/api/progress/achievements'].get);
    assert.ok(spec.paths['/api/skills/{skillId}/quiz-availability'].get);
    assert.equal(spec.paths['/api/quizzes/attempts'], undefined);
    const explorer = await api('/api/docs/');
    assert.equal(explorer.status, 200);
    assert.match(await explorer.text(), /Skill Tree API Explorer/u);

    const health = await api('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('cache-control'), 'no-store, max-age=0');
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(await health.json(), {
      success: true,
      data: { status: 'ok', database: 'connected' },
    });

    const workbenchStatus = await api('/api/dev/workbench/status');
    assert.equal(workbenchStatus.status, 200);
    const statusData = (await workbenchStatus.json()).data;
    assert.ok(statusData.migrations.some((migration) => migration.name === '010_learning_history_and_idempotency.sql'));
    const workbenchSource = await api('/api/dev/workbench/sources/backend-app');
    assert.equal(workbenchSource.status, 200);
    const sourceData = (await workbenchSource.json()).data;
    assert.equal(sourceData.path, 'backend/src/app.js');
    assert.doesNotMatch(sourceData.content, /quizzesRouter/u);
    const unknownSource = await api('/api/dev/workbench/sources/../../.env');
    assert.equal(unknownSource.status, 404);

    const preflight = await api('/api/admin/questions/1', {
      method: 'OPTIONS',
      origin: appOrigin,
    });
    assert.equal(preflight.status, 204);
    assert.match(preflight.headers.get('access-control-allow-methods'), /\bPUT\b/u);
    const quizPreflight = await api('/api/skills/any-skill/quiz-availability', {
      method: 'OPTIONS',
      origin: appOrigin,
    });
    assert.equal(quizPreflight.status, 204);
    assert.match(quizPreflight.headers.get('access-control-allow-headers'), /\bIdempotency-Key\b/u);

    const originalQuery = pool.query;
    pool.query = async () => { throw new Error('simulated database outage'); };
    try {
      const unavailable = await api('/api/health');
      assert.equal(unavailable.status, 503);
      const payload = await unavailable.json();
      assert.equal(payload.error.code, 'DATABASE_UNAVAILABLE');
      assert.ok(payload.error.requestId);
    } finally {
      pool.query = originalQuery;
    }

    const originalConnect = pool.connect;
    const originalConsoleError = console.error;
    pool.connect = async () => {
      const error = new Error('simulated database connection failure');
      error.code = 'ECONNREFUSED';
      throw error;
    };
    console.error = () => {};
    try {
      const unavailable = await api('/api/skills');
      assert.equal(unavailable.status, 503);
      const payload = await unavailable.json();
      assert.equal(payload.error.code, 'DATABASE_UNAVAILABLE');
      assert.ok(payload.error.requestId);
    } finally {
      pool.connect = originalConnect;
      console.error = originalConsoleError;
    }
  });

  await t.test('validation errors use fields and always include a requestId', async () => {
    const response = await api('/api/auth/register', {
      method: 'POST',
      origin: appOrigin,
      body: { email: 'not-an-email', password: 'x' },
    });
    assert.equal(response.status, 400);
    const payload = await response.json();
    assert.equal(payload.success, false);
    assert.equal(payload.error.code, 'VALIDATION_ERROR');
    assert.ok(payload.error.requestId);
    assert.ok(payload.error.fields.email);
    assert.ok(payload.error.fields.password);
    assert.equal('details' in payload.error, false);

    const malformed = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: appOrigin },
      body: '{',
    });
    assert.equal(malformed.status, 400);
    const malformedPayload = await malformed.json();
    assert.equal(malformedPayload.error.code, 'INVALID_JSON');
    assert.ok(malformedPayload.error.requestId);
  });

  await t.test('registration creates a login-ready account and sends no verification token', async () => {
    const email = `it-register-${tag}@example.test`;
    const response = await api('/api/auth/register', {
      method: 'POST', origin: appOrigin, body: { email, password },
    });
    assert.equal(response.status, 201);
    const registered = await response.json();
    assert.equal(registered.data.email, email);
    assert.equal(registered.data.onboardingCompleted, false);
    assert.equal(registered.data.nextStep, '/onboarding');
    const registrationCookie = cookieFrom(response, 'sid');
    const account = await pool.query(
      `SELECT id::text AS id, email_verified_at AS "emailVerifiedAt"
       FROM users WHERE email_normalized = $1`,
      [email],
    );
    assert.ok(account.rows[0]?.emailVerifiedAt);
    fixtures.userIds.push(account.rows[0].id);
    const verificationTokens = await pool.query(
      `SELECT id FROM email_tokens WHERE user_id = $1 AND purpose = 'verify_email' AND used_at IS NULL`,
      [account.rows[0].id],
    );
    assert.equal(verificationTokens.rowCount, 0);

    const currentMember = await api('/api/me', { cookie: registrationCookie });
    assert.equal(currentMember.status, 200);
    assert.equal((await currentMember.json()).data.userId, account.rows[0].id);

    const onboarding = await api('/api/me/profile', {
      method: 'PATCH',
      cookie: registrationCookie,
      origin: appOrigin,
      body: { username: `R_${tag.slice(0, 8)}`, avatarId: 'avatar-02' },
    });
    assert.equal(onboarding.status, 200);
    assert.equal((await onboarding.json()).data.onboardingCompleted, true);
  });

  await t.test('member session owns identity and onboarding updates only that member', async () => {
    const login = await api('/api/auth/login', {
      method: 'POST',
      origin: appOrigin,
      body: { email: member.email, password },
    });
    assert.equal(login.status, 200);
    memberCookie = cookieFrom(login, 'sid');
    const current = await api('/api/me', { cookie: memberCookie });
    const currentPayload = await current.json();
    assert.equal(current.status, 200);
    assert.equal(currentPayload.data.userId, member.id);
    assert.equal(currentPayload.data.username, member.nickname);
    assert.equal(currentPayload.data.onboardingCompleted, false);

    const update = await api('/api/me/profile', {
      method: 'PATCH',
      cookie: memberCookie,
      origin: appOrigin,
      body: { userId: otherMember.id, username: `P_${tag.slice(0, 6)}`, avatarId: 'avatar-03' },
    });
    assert.equal(update.status, 200);
    const updated = await update.json();
    assert.equal(updated.data.userId, member.id);
    assert.equal(updated.data.onboardingCompleted, true);
    const untouched = await pool.query('SELECT nickname, onboarding_completed FROM member_profiles WHERE user_id = $1', [otherMember.id]);
    assert.equal(untouched.rows[0].onboarding_completed, false);

    const duplicate = await api('/api/me/profile', {
      method: 'PATCH',
      cookie: memberCookie,
      origin: appOrigin,
      body: { username: otherMember.nickname, avatarId: 'avatar-01' },
    });
    assert.equal(duplicate.status, 409);
    assert.equal((await duplicate.json()).error.code, 'USERNAME_TAKEN');

    const anonymous = await api('/api/me');
    assert.equal(anonymous.status, 401);
    const memberCannotUseAdminApi = await api('/api/admin/members', { cookie: memberCookie });
    assert.equal(memberCannotUseAdminApi.status, 401);
  });

  await t.test('member achievements are session-scoped and do not expose eligible state', async () => {
    const anonymous = await api('/api/progress/achievements');
    assert.equal(anonymous.status, 401);

    const response = await api('/api/progress/achievements', { cookie: memberCookie });
    assert.equal(response.status, 200);
    const data = (await response.json()).data;
    assert.equal(data.items.length, 5);
    assert.deepEqual(data.items.map((item) => item.id), [
      'first-steps',
      'learning-beginner',
      'steady-growth',
      'keep-improving',
      'skill-explorer',
    ]);
    assert.ok(data.items.every((item) => item.status === 'locked' && item.earnedAt === null));
    assert.ok(data.items.every((item) => !Object.hasOwn(item, 'eligible')));

    const spoofedUserId = await api(`/api/progress/achievements?userId=${otherMember.id}`, { cookie: memberCookie });
    assert.equal(spoofedUserId.status, 200);
    assert.deepEqual((await spoofedUserId.json()).data, data);
  });

  await t.test('member XP is session-scoped and sums posted ledger entries only', async () => {
    const anonymous = await api('/api/me/xp');
    assert.equal(anonymous.status, 401);

    const emptyBalance = await api('/api/me/xp', { cookie: memberCookie });
    assert.equal(emptyBalance.status, 200);
    assert.deepEqual((await emptyBalance.json()).data, { totalXp: '0' });

    const ledgerRows = [
      [randomUUID(), member.id, 30],
      [randomUUID(), member.id, 20],
      [randomUUID(), otherMember.id, 91],
    ];
    for (const [eventId, userId, amount] of ledgerRows) {
      await pool.query(
        `INSERT INTO xp_outbox(event_id, user_id, source_type, source_id, event_type, amount, status)
         VALUES ($1, $2, 'xp_api_test', $3, 'test.award', NULL, 'completed')`,
        [eventId, userId, eventId],
      );
      await pool.query(
        'INSERT INTO xp_ledger(event_id, user_id, amount, reason) VALUES ($1, $2, $3, \'test.award\')',
        [eventId, userId, amount],
      );
    }

    const spoofedUserId = await api(`/api/me/xp?userId=${otherMember.id}`, { cookie: memberCookie });
    assert.equal(spoofedUserId.status, 200);
    assert.deepEqual((await spoofedUserId.json()).data, { totalXp: '50' });

    const otherLogin = await api('/api/auth/login', {
      method: 'POST',
      origin: appOrigin,
      body: { email: otherMember.email, password },
    });
    assert.equal(otherLogin.status, 200);
    const otherCookie = cookieFrom(otherLogin, 'sid');
    const otherBalance = await api('/api/me/xp', { cookie: otherCookie });
    assert.equal(otherBalance.status, 200);
    assert.deepEqual((await otherBalance.json()).data, { totalXp: '91' });
  });

  await t.test('pending XP Outbox is excluded from member XP total', async () => {
    const pendingMember = await createMember('pending-xp');
    const login = await api('/api/auth/login', {
      method: 'POST',
      origin: appOrigin,
      body: { email: pendingMember.email, password },
    });
    assert.equal(login.status, 200);
    const pendingCookie = cookieFrom(login, 'sid');

    const postedEventId = randomUUID();
    const pendingEventId = randomUUID();
    await pool.query(
      `INSERT INTO xp_outbox(event_id, user_id, source_type, source_id, event_type, amount, status)
       VALUES ($1, $2, 'xp_api_test', $4, 'test.award', 100, 'completed'),
              ($3, $2, 'xp_api_test', $5, 'test.pending', 75, 'pending')`,
      [postedEventId, pendingMember.id, pendingEventId, `posted-${postedEventId}`, `pending-${pendingEventId}`],
    );
    await pool.query(
      'INSERT INTO xp_ledger(event_id, user_id, amount, reason) VALUES ($1, $2, 100, \'test.award\')',
      [postedEventId, pendingMember.id],
    );

    const balance = await api('/api/me/xp', { cookie: pendingCookie });
    assert.equal(balance.status, 200);
    assert.deepEqual((await balance.json()).data, { totalXp: '100' });
  });

  await t.test('forgot-password does not reveal whether an email exists', async () => {
    const subjectHash = hashRateLimitSubject('password_reset', member.email);
    await pool.query(
      `INSERT INTO auth_rate_limits(scope, subject_hash, failure_count, last_sent_at, updated_at)
       VALUES ('password_reset', $1, 0, now(), now())
       ON CONFLICT (scope, subject_hash) DO UPDATE SET last_sent_at = now(), updated_at = now()`,
      [subjectHash],
    );
    const known = await api('/api/auth/forgot-password', {
      method: 'POST', origin: appOrigin, body: { email: member.email },
    });
    const unknown = await api('/api/auth/forgot-password', {
      method: 'POST', origin: appOrigin, body: { email: `missing-${tag}@example.test` },
    });
    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.deepEqual(await known.json(), await unknown.json());
  });

  await t.test('reset code is rate-limited, single-use, and reset revokes all sessions', async () => {
    await pool.query(
      `INSERT INTO email_tokens(user_id, token_hash, purpose, expires_at)
       VALUES ($1, $2, 'reset_password', now() + interval '10 minutes')`,
      [member.id, digestEmailCode(member.id, resetCode)],
    );
    const wrongCode = await api('/api/auth/reset-password/verify', {
      method: 'POST', origin: appOrigin, body: { email: member.email, code: '999999' },
    });
    assert.equal(wrongCode.status, 400);
    assert.equal((await wrongCode.json()).error.code, 'INVALID_OR_EXPIRED_CODE');
    const failedAttempts = await pool.query(
      'SELECT attempt_count FROM email_tokens WHERE token_hash = $1',
      [digestEmailCode(member.id, resetCode)],
    );
    assert.equal(failedAttempts.rows[0].attempt_count, 1);

    const lockedCode = '123456';
    await pool.query(
      `INSERT INTO email_tokens(user_id, token_hash, purpose, expires_at)
       VALUES ($1, $2, 'reset_password', now() + interval '10 minutes')`,
      [otherMember.id, digestEmailCode(otherMember.id, lockedCode)],
    );
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const invalid = await api('/api/auth/reset-password/verify', {
        method: 'POST', origin: appOrigin, body: { email: otherMember.email, code: '999999' },
      });
      assert.equal(invalid.status, 400);
    }
    const exhausted = await api('/api/auth/reset-password/verify', {
      method: 'POST', origin: appOrigin, body: { email: otherMember.email, code: lockedCode },
    });
    assert.equal(exhausted.status, 400);
    assert.equal((await exhausted.json()).error.code, 'INVALID_OR_EXPIRED_CODE');

    const verify = await api('/api/auth/reset-password/verify', {
      method: 'POST', origin: appOrigin, body: { email: member.email, code: resetCode },
    });
    assert.equal(verify.status, 204);
    const tokenBeforeReset = await pool.query('SELECT used_at FROM email_tokens WHERE token_hash = $1', [digestEmailCode(member.id, resetCode)]);
    assert.equal(tokenBeforeReset.rows[0].used_at, null);

    const expiredMember = await createMember('expired');
    const expiredCode = '000007';
    await pool.query(
      `INSERT INTO email_tokens(user_id, token_hash, purpose, created_at, expires_at)
       VALUES ($1, $2, 'reset_password', now() - interval '2 hours', now() - interval '1 hour')`,
      [expiredMember.id, digestEmailCode(expiredMember.id, expiredCode)],
    );
    const expiredCheck = await api('/api/auth/reset-password/verify', {
      method: 'POST', origin: appOrigin, body: { email: expiredMember.email, code: expiredCode },
    });
    assert.equal(expiredCheck.status, 400);
    assert.equal((await expiredCheck.json()).error.code, 'INVALID_OR_EXPIRED_CODE');

    const reset = await api('/api/auth/reset-password', {
      method: 'POST', origin: appOrigin, body: { email: member.email, code: resetCode, password: 'NewSkill9' },
    });
    assert.equal(reset.status, 204);
    assert.match(reset.headers.get('set-cookie'), /Max-Age=0/u);
    const consumedCheck = await api('/api/auth/reset-password/verify', {
      method: 'POST', origin: appOrigin, body: { email: member.email, code: resetCode },
    });
    assert.equal(consumedCheck.status, 400);
    assert.equal((await consumedCheck.json()).error.code, 'INVALID_OR_EXPIRED_CODE');
    const oldSession = await api('/api/me', { cookie: memberCookie });
    assert.equal(oldSession.status, 401);

    const login = await api('/api/auth/login', {
      method: 'POST', origin: appOrigin, body: { email: member.email, password: 'NewSkill9' },
    });
    assert.equal(login.status, 200);
    memberCookie = cookieFrom(login, 'sid');
  });

  await t.test('skill catalog and progress use one catalog version and completion revisions are idempotent', async () => {
    const catalog = await api('/api/skills');
    const catalogData = (await catalog.json()).data;
    assert.equal(catalog.status, 200);
    assert.equal(catalogData.catalogVersion, activeCatalogVersion);
    assert.ok(catalogData.skills.some((skill) => skill.skillId === fixtures.skillId));

    const initial = await api('/api/progress', { cookie: memberCookie });
    const initialData = (await initial.json()).data;
    assert.equal(initialData.catalogVersion, catalogData.catalogVersion);
    assert.equal(initialData.revision, '0');
    assert.deepEqual(initialData.completedSkillIds, []);

    const attemptIds = [randomUUID(), randomUUID(), randomUUID()];
    const historyTimestamp = '2026-11-25T10:30:00.123456Z';
    const skillTitle = `Integration ${tag}`;
    const otherSkillId = `${fixtures.skillId}-history`;
    fixtures.extraSkillIds.push(otherSkillId);
    await pool.query(
      'INSERT INTO skills(id, category_id, unit_id, title, catalog_version, sort_order) VALUES ($1, $2, \'01\', $3, $4, 2)',
      [otherSkillId, fixtures.categoryId, `Other history ${tag}`, activeCatalogVersion],
    );
    const otherSkillAttemptId = randomUUID();
    await pool.query(
      `INSERT INTO quiz_attempts(id, user_id, skill_id, skill_title_snapshot, catalog_version, status, total_questions,
                                 correct_count, passed, completed_at)
       VALUES ($1, $2, $3, $4, $5, 'completed', 5, 3, false, $6::timestamptz)`,
      [otherSkillAttemptId, member.id, otherSkillId, `Other history ${tag}`, activeCatalogVersion, '2026-11-25T10:31:00.123456Z'],
    );
    for (const attemptId of attemptIds) {
      await pool.query(
        `INSERT INTO quiz_attempts(id, user_id, skill_id, skill_title_snapshot, catalog_version, status, total_questions,
                                   correct_count, passed, completed_at)
         VALUES ($1, $2, $3, $4, $5, 'completed', 5, 5, true, $6::timestamptz)`,
        [attemptId, member.id, fixtures.skillId, skillTitle, activeCatalogVersion, historyTimestamp],
      );
    }
    const attemptId = attemptIds[0];
    const otherAttemptId = randomUUID();
    await pool.query(
      `INSERT INTO quiz_attempts(id, user_id, skill_id, skill_title_snapshot, catalog_version, status, total_questions,
                                 correct_count, passed, completed_at)
       VALUES ($1, $2, $3, $4, $5, 'completed', 5, 4, true, $6::timestamptz)`,
      [otherAttemptId, otherMember.id, fixtures.skillId, skillTitle, activeCatalogVersion, historyTimestamp],
    );
    let client = await pool.connect();
    let first;
    let firstXpEvent;
    let repeatedXpEvent;
    try {
      await client.query('BEGIN');
      first = await recordSkillCompletion(client, { userId: member.id, skillId: fixtures.skillId, attemptId });
      firstXpEvent = await enqueueSkillFirstPassXpEvent(client, { userId: member.id, skillId: fixtures.skillId, attemptId });
      repeatedXpEvent = await enqueueSkillFirstPassXpEvent(client, { userId: member.id, skillId: fixtures.skillId, attemptId });
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    assert.equal(first.newlyCompleted, true);
    assert.equal(first.revision, '1');
    assert.equal(firstXpEvent.created, true);
    assert.equal(repeatedXpEvent.created, false);
    assert.equal(repeatedXpEvent.eventId, firstXpEvent.eventId);
    const outbox = await pool.query(
      `SELECT user_id::text AS "userId", amount, payload
       FROM xp_outbox WHERE event_id = $1`,
      [firstXpEvent.eventId],
    );
    assert.equal(outbox.rows[0].userId, member.id);
    assert.equal(outbox.rows[0].amount, null);
    assert.deepEqual(outbox.rows[0].payload, {
      skillId: fixtures.skillId,
      attemptId,
      catalogVersion: activeCatalogVersion,
      completedAt: new Date(historyTimestamp).toISOString(),
    });

    client = await pool.connect();
    let duplicate;
    try {
      await client.query('BEGIN');
      duplicate = await recordSkillCompletion(client, { userId: member.id, skillId: fixtures.skillId, attemptId });
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    assert.equal(duplicate.newlyCompleted, false);
    assert.equal(duplicate.revision, '1');
    const awardCount = await pool.query(
      'SELECT count(*)::int AS count FROM member_achievements WHERE user_id = $1',
      [member.id],
    );
    assert.equal(awardCount.rows[0].count, 1);
    const eventCount = await pool.query(
      `SELECT count(*)::int AS count FROM xp_outbox
       WHERE user_id = $1 AND event_type = 'skill.first_pass' AND payload->>'skillId' = $2`,
      [member.id, fixtures.skillId],
    );
    assert.equal(eventCount.rows[0].count, 1);

    const afterCompletion = await api('/api/progress', { cookie: memberCookie });
    const afterData = (await afterCompletion.json()).data;
    assert.equal(afterData.revision, '1');
    assert.deepEqual(afterData.completedSkillIds, [fixtures.skillId]);

    const achievementResponse = await api('/api/progress/achievements', { cookie: memberCookie });
    assert.equal(achievementResponse.status, 200);
    const achievementItems = (await achievementResponse.json()).data.items;
    assert.equal(achievementItems.find((item) => item.id === 'learning-beginner').status, 'earned');
    assert.equal(achievementItems.find((item) => item.id === 'learning-beginner').earnedAt !== null, true);
    assert.ok(achievementItems.filter((item) => item.id !== 'learning-beginner').every((item) => item.status === 'locked'));
    const storedAchievement = await pool.query(
      `SELECT source_type, source_id, rule_version
       FROM member_achievements WHERE user_id = $1 AND achievement_id = 'learning-beginner'`,
      [member.id],
    );
    assert.deepEqual(storedAchievement.rows, [{
      source_type: 'skill_completion',
      source_id: attemptId,
      rule_version: 1,
    }]);

    await assert.rejects(
      recordSkillCompletion(pool, { userId: member.id, skillId: fixtures.skillId, attemptId: randomUUID() }),
      (error) => error.code === 'SKILL_COMPLETION_REQUIRES_PASSED_ATTEMPT',
    );

    const unauthenticatedHistory = await api('/api/progress/history');
    assert.equal(unauthenticatedHistory.status, 401);
    const firstPage = await api(`/api/progress/history?skillId=${fixtures.skillId}&limit=2`, { cookie: memberCookie });
    assert.equal(firstPage.status, 200);
    const firstPageData = (await firstPage.json()).data;
    const expectedIds = [...attemptIds].sort().reverse();
    assert.deepEqual(firstPageData.items.map((item) => item.activityId), expectedIds.slice(0, 2));
    assert.ok(firstPageData.items.every((item) => item.skillId === fixtures.skillId));
    assert.ok(firstPageData.items.every((item) => item.skillTitle.startsWith('Integration ')));
    assert.ok(firstPageData.nextCursor);

    const secondPage = await api(`/api/progress/history?skillId=${fixtures.skillId}&limit=2&cursor=${encodeURIComponent(firstPageData.nextCursor)}`, { cookie: memberCookie });
    assert.equal(secondPage.status, 200);
    const secondPageData = (await secondPage.json()).data;
    assert.deepEqual(secondPageData.items.map((item) => item.activityId), expectedIds.slice(2));
    assert.equal(secondPageData.nextCursor, null);
    assert.ok(![...firstPageData.items, ...secondPageData.items].some((item) => item.activityId === otherAttemptId));
    assert.ok(![...firstPageData.items, ...secondPageData.items].some((item) => item.activityId === otherSkillAttemptId));
    const mismatchedCursorFilter = await api(
      `/api/progress/history?skillId=${otherSkillId}&cursor=${encodeURIComponent(firstPageData.nextCursor)}`,
      { cookie: memberCookie },
    );
    assert.equal(mismatchedCursorFilter.status, 400);
    const filteredOtherSkill = await api(`/api/progress/history?skillId=${otherSkillId}`, { cookie: memberCookie });
    assert.deepEqual((await filteredOtherSkill.json()).data.items.map((item) => item.activityId), [otherSkillAttemptId]);

    const invalidLimit = await api('/api/progress/history?limit=0', { cookie: memberCookie });
    assert.equal(invalidLimit.status, 400);
    assert.equal((await invalidLimit.json()).error.code, 'VALIDATION_ERROR');
    const invalidTimestampCursor = Buffer.from(JSON.stringify({
      completedAt: '2026-02-31T10:30:00.000000Z',
      activityId: attemptIds[0],
    }), 'utf8').toString('base64url');
    const invalidCursor = await api(`/api/progress/history?cursor=${invalidTimestampCursor}`, { cookie: memberCookie });
    assert.equal(invalidCursor.status, 400);
    assert.equal((await invalidCursor.json()).error.code, 'VALIDATION_ERROR');
  });

  await t.test('learning history is member-scoped and ordered by completion time', async () => {
    const newerAttemptId = randomUUID();
    const olderAttemptId = randomUUID();
    const otherMemberAttemptId = randomUUID();
    const historySkillId = `${fixtures.skillId}-history-isolation`;
    const historySkillTitle = `History isolation ${tag}`;
    fixtures.extraSkillIds.push(historySkillId);
    await pool.query(
      'INSERT INTO skills(id, category_id, unit_id, title, catalog_version, sort_order) VALUES ($1, $2, \'01\', $3, $4, 3)',
      [historySkillId, fixtures.categoryId, historySkillTitle, activeCatalogVersion],
    );
    const historyRows = [
      [newerAttemptId, member.id, '2026-12-04T03:00:00.000Z'],
      [olderAttemptId, member.id, '2026-12-03T03:00:00.000Z'],
      [otherMemberAttemptId, otherMember.id, '2026-12-05T03:00:00.000Z'],
    ];

    for (const [attemptId, userId, completedAt] of historyRows) {
      await pool.query(
        `INSERT INTO quiz_attempts(id, user_id, skill_id, skill_title_snapshot, catalog_version,
                                   status, total_questions, correct_count, passed, completed_at)
         VALUES ($1, $2, $3, $4, $5, 'completed', 5, 4, true, $6::timestamptz)`,
        [attemptId, userId, historySkillId, historySkillTitle, activeCatalogVersion, completedAt],
      );
    }

    const unauthenticated = await api('/api/progress/history');
    assert.equal(unauthenticated.status, 401);

    const response = await api(`/api/progress/history?skillId=${historySkillId}`, { cookie: memberCookie });
    assert.equal(response.status, 200);
    const data = (await response.json()).data;
    assert.deepEqual(data.items.map((item) => item.activityId), [newerAttemptId, olderAttemptId]);
    assert.ok(data.items.every((item) => item.result.passed === true));
    assert.equal(data.nextCursor, null);
    assert.ok(!data.items.some((item) => item.activityId === otherMemberAttemptId));

    const empty = await api('/api/progress/history?skillId=missing-history-skill', { cookie: memberCookie });
    assert.equal(empty.status, 200);
    assert.deepEqual((await empty.json()).data.items, []);
  });

  await t.test('C question readiness filters general bank formats and counts only three-choice single questions', async () => {
    const multiChoiceId = await createQuestion(`Multiple-choice fixture ${tag}`);
    await pool.query(
      `UPDATE questions SET answer_mode = 'multiple', correct_choices = '[0,1]'::jsonb WHERE id = $1`,
      [multiChoiceId],
    );
    await pool.query(
      `INSERT INTO questions(skill_id, prompt, choices, correct_choice, answer_mode, correct_choices,
                             choice_explanations, explanation, difficulty, status, active)
       VALUES ($1, $2, '["A","B","C","D"]'::jsonb, 0, 'single', '[0]'::jsonb,
               '["Correct","Incorrect","Incorrect","Incorrect"]'::jsonb, 'Explanation', 'beginner', 'published', true)`,
      [fixtures.skillId, `Four-choice fixture ${tag}`],
    );
    const questions = await listPublishedQuestionsForSkill(pool, fixtures.skillId);
    assert.equal(questions.length, 7);
    assert.equal(questions.filter((question) => (
      question.answerMode === 'single' && question.choices.length === 3 && question.correctChoices.length === 1
    )).length, 5);

    const coverage = await getPublishedQuestionCoverage(pool, 5);
    const skillCoverage = coverage.skills.find((skill) => skill.skillId === fixtures.skillId);
    assert.equal(skillCoverage.publishedQuestionCount, 7);
    assert.equal(skillCoverage.cQuizEligibleQuestionCount, 5);
    assert.equal(skillCoverage.meetsMinimum, true);
    assert.equal(skillCoverage.meetsCQuizMinimum, true);
    assert.equal(coverage.ready, coverage.skills.every((skill) => skill.meetsMinimum));
    assert.equal((await api(`/api/quiz/questions?skillId=${fixtures.skillId}`)).status, 404);

    await assert.rejects(
      pool.query(
        `INSERT INTO questions(skill_id, prompt, choices, correct_choice, answer_mode, correct_choices,
                               choice_explanations, explanation, difficulty, status, active)
         VALUES ($1, $2, '["A","B"]'::jsonb, 0, 'multiple', '[0,0]'::jsonb,
                 '["A","B"]'::jsonb, 'invalid', 'beginner', 'published', true)`,
        [fixtures.skillId, `Invalid duplicate indexes ${tag}`],
      ),
      (error) => error.code === '23514',
    );
  });

  await t.test('quiz availability is member-scoped and reports only safe eligibility data', async () => {
    const available = await api(`/api/skills/${fixtures.skillId}/quiz-availability`, { cookie: memberCookie });
    assert.equal(available.status, 200);
    const availableData = (await available.json()).data;
    assert.deepEqual(availableData, {
      skillId: fixtures.skillId,
      available: true,
      reason: null,
      missingPrerequisiteSkillIds: [],
      availableQuestionCount: 5,
      requiredQuestionCount: 5,
    });
    assert.doesNotMatch(JSON.stringify(availableData), /prompt|choices|correct/u);

    const insufficientSkillId = `${fixtures.skillId}-insufficient`;
    fixtures.extraSkillIds.push(insufficientSkillId);
    await pool.query(
      `INSERT INTO skills(id, category_id, unit_id, title, catalog_version, sort_order)
       VALUES ($1, $2, '01', $3, $4, 2)`,
      [insufficientSkillId, fixtures.categoryId, `Insufficient questions ${tag}`, activeCatalogVersion],
    );
    const insufficient = await api(`/api/skills/${insufficientSkillId}/quiz-availability`, { cookie: memberCookie });
    assert.equal(insufficient.status, 200);
    const insufficientData = (await insufficient.json()).data;
    assert.equal(insufficientData.available, false);
    assert.equal(insufficientData.reason, 'INSUFFICIENT_QUESTIONS');
    assert.equal(insufficientData.availableQuestionCount, 0);

    const unauthenticated = await api(`/api/skills/${fixtures.skillId}/quiz-availability`);
    assert.equal(unauthenticated.status, 401);
    const unknownSkill = await api('/api/skills/no-such-skill/quiz-availability', { cookie: memberCookie });
    assert.equal(unknownSkill.status, 404);
    assert.equal((await unknownSkill.json()).error.code, 'SKILL_NOT_FOUND');
  });

  await t.test('admin member actions use admin session and suspend invalidates member session', async () => {
    const login = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: admin.username, password },
    });
    assert.equal(login.status, 200);
    adminCookie = cookieFrom(login, 'admin_sid');

    const listing = await api('/api/admin/members?keyword=missing&page=1');
    assert.equal(listing.status, 401);
    const members = await api('/api/admin/members?keyword=it-', { cookie: adminCookie });
    assert.equal(members.status, 200);
    assert.ok((await members.json()).data.items.some((item) => item.userId === member.id));

    const detail = await api(`/api/admin/members/${member.id}`, { cookie: adminCookie });
    assert.equal(detail.status, 200);
    assert.equal((await detail.json()).data.xp, '0');

    const suspended = await api(`/api/admin/members/${member.id}/suspend`, {
      method: 'POST', cookie: adminCookie, origin: appOrigin,
    });
    assert.equal(suspended.status, 200);
    assert.equal((await api('/api/me', { cookie: memberCookie })).status, 401);
    const suspendedLogin = await api('/api/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { email: member.email, password: 'NewSkill9' },
    });
    assert.equal(suspendedLogin.status, 403);
    assert.equal((await suspendedLogin.json()).error.code, 'ACCOUNT_SUSPENDED');

    const restored = await api(`/api/admin/members/${member.id}/restore`, {
      method: 'POST', cookie: adminCookie, origin: appOrigin,
    });
    assert.equal(restored.status, 200);
    assert.equal((await api('/api/me', { cookie: memberCookie })).status, 401);
  });

  await t.test('owner can revoke a team account but cannot change its role through the runtime API', async () => {
    const editorLogin = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: admin.username, password },
    });
    const editorCookie = cookieFrom(editorLogin, 'admin_sid');
    assert.equal((await api('/api/admin/team', { cookie: editorCookie })).status, 403);

    const ownerLogin = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: `owner_${tag}`, password },
    });
    const ownerCookie = cookieFrom(ownerLogin, 'admin_sid');
    const team = await api('/api/admin/team', { cookie: ownerCookie });
    assert.equal(team.status, 200);
    const teamData = (await team.json()).data;
    assert.ok(teamData.some((account) => account.id === fixtures.adminId && account.role === 'editor'));
    assert.equal(JSON.stringify(teamData).includes('passwordHash'), false);

    const roleChange = await api(`/api/admin/team/${fixtures.adminId}`, {
      method: 'PATCH', cookie: ownerCookie, origin: appOrigin, body: { role: 'owner' },
    });
    assert.equal(roleChange.status, 400);

    const disabled = await api(`/api/admin/team/${fixtures.adminId}`, {
      method: 'PATCH', cookie: ownerCookie, origin: appOrigin, body: { disabled: true },
    });
    assert.equal(disabled.status, 200);
    assert.equal((await api('/api/admin/me', { cookie: editorCookie })).status, 401);
  });

  await t.test('member logout revokes the session and clears its cookie', async () => {
    const login = await api('/api/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { email: member.email, password: 'NewSkill9' },
    });
    assert.equal(login.status, 200);
    const activeCookie = cookieFrom(login, 'sid');
    const logout = await api('/api/auth/logout', {
      method: 'POST', cookie: activeCookie, origin: appOrigin,
    });
    assert.equal(logout.status, 204);
    assert.match(logout.headers.get('set-cookie'), /Max-Age=0/u);
    assert.equal((await api('/api/me', { cookie: activeCookie })).status, 401);
  });

  await t.test('migration rerun accepts unchanged checksums and rejects a modified record', async () => {
    const migrationSql = await readFile(new URL('../migrations/009_question_answer_index_integrity.sql', import.meta.url), 'utf8');
    const checksum = createHash('sha256').update(migrationSql).digest('hex');
    const migrationName = '009_question_answer_index_integrity.sql';
    await pool.query('UPDATE schema_migrations SET checksum = $1 WHERE name = $2', ['0'.repeat(64), migrationName]);
    try {
      const run = spawnSync(process.execPath, ['scripts/migrate.js'], {
        cwd: fileURLToPath(new URL('..', import.meta.url)),
        env: process.env,
        encoding: 'utf8',
      });
      assert.equal(run.status, 1);
      assert.match(run.stderr, /Applied migration was modified: 009_question_answer_index_integrity\.sql/u);
    } finally {
      await pool.query('UPDATE schema_migrations SET checksum = $1 WHERE name = $2', [checksum, migrationName]);
    }
  });
});
