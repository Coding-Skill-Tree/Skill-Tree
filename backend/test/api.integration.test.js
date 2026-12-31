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
const fixtures = {
  userIds: [],
  memberEmails: [],
  adminId: null,
  ownerId: null,
  inviteAdminIds: [],
  adminInviteIds: [],
  categoryId: `it-${tag}`,
  skillId: `it-${tag}`,
  extraSkillIds: [],
  questionIds: [],
};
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
    CREATE TRIGGER ${name} BEFORE INSERT ON ${table} FOR EACH ${table === 'member_achievements' ? 'STATEMENT' : `ROW WHEN (NEW.user_id = ${userId})`} EXECUTE FUNCTION ${name}();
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
    assert.deepEqual(state.awards.map((row) => row.achievement_id), []);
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
    assert.deepEqual(before.awards.map((row) => row.achievement_id), []);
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
    assert.deepEqual(state.awards.map((row) => row.achievement_id), ['steady-growth']);
    const award = state.awards[0];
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
      assert.deepEqual(state.awards.map((row) => row.achievement_id), []);
      assert.deepEqual(state.history, [attemptId]);
    }
  });

  let achievementResponses;
  await t.test('D05-E04 isolates two different earned sets and ignores a supplied user ID', async () => {
    const path = '/api/progress/achievements';
    assert.equal((await api(path)).status, 401);
    achievementResponses = [];
    for (const [cookie, otherId, expected] of [
      [singleCookie, crossing.id, []],
      [crossingCookie, single.id, ['steady-growth']],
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
         WHERE a.active OR m.user_id IS NOT NULL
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
    if (fixtures.questionIds.length) {
      await pool.query('DELETE FROM questions WHERE id::text = ANY($1::text[])', [fixtures.questionIds]);
    }
    await pool.query('DELETE FROM questions WHERE skill_id = $1', [fixtures.skillId]);
    if (fixtures.extraSkillIds.length) {
      await pool.query('DELETE FROM questions WHERE skill_id = ANY($1::text[])', [fixtures.extraSkillIds]);
    }
    await pool.query('DELETE FROM users WHERE id = ANY($1::bigint[])', [fixtures.userIds]);
    if (fixtures.inviteAdminIds.length) await pool.query('DELETE FROM admin_accounts WHERE id = ANY($1::bigint[])', [fixtures.inviteAdminIds]);
    if (fixtures.adminInviteIds.length) await pool.query('DELETE FROM admin_invites WHERE id = ANY($1::bigint[])', [fixtures.adminInviteIds]);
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

test('P2-B-05 failed and abandoned quiz attempts', async (t) => {
  async function startAttempt(cookie) {
    const response = await api('/api/quizzes/attempts', {
      method: 'POST', cookie, origin: appOrigin, body: { skillId: fixtures.skillId },
      headers: { 'Idempotency-Key': randomUUID() },
    });
    assert.equal(response.status, 201);
    const { data } = await response.json();
    assert.equal(data.skillId, fixtures.skillId);
    assert.equal(data.status, 'in_progress');
    assert.equal(data.totalCount, 5);
    return data.attemptId;
  }

  async function readProgress(cookie) {
    const response = await api('/api/progress', { cookie });
    assert.equal(response.status, 200);
    return (await response.json()).data;
  }

  await t.test('a result of 3 out of 5 does not change permanent progress', async () => {
    const account = await createMember('quizfail');
    const cookie = await loginMember(account);
    const initialProgress = await readProgress(cookie);
    assert.deepEqual(initialProgress.completedSkillIds, []);
    const attemptId = await startAttempt(cookie);

    // All five fixture questions use choice 0 as the correct answer.
    for (const [index, selectedChoice] of [0, 0, 0, 1, 1].entries()) {
      const response = await api(`/api/quizzes/attempts/${attemptId}/answers`, {
        method: 'POST', cookie, origin: appOrigin,
        body: { ordinal: index + 1, selectedChoices: [selectedChoice] },
      });
      assert.equal(response.status, 200);
    }

    const completion = await finalize(cookie, attemptId);
    assert.equal(completion.status, 200);
    const result = await api(`/api/quizzes/attempts/${attemptId}/result`, { cookie });
    assert.equal(result.status, 200);
    const { data } = await result.json();
    assert.equal(data.status, 'completed');
    assert.equal(data.correctCount, 3);
    assert.equal(data.totalCount, 5);
    assert.equal(data.passed, false);
    assert.deepEqual(await readProgress(cookie), initialProgress);
  });

  await t.test('starting the same skill again cancels the abandoned attempt', async () => {
    const account = await createMember('quizexit');
    const cookie = await loginMember(account);
    const initialProgress = await readProgress(cookie);
    const oldAttemptId = await startAttempt(cookie);
    const answer = await api(`/api/quizzes/attempts/${oldAttemptId}/answers`, {
      method: 'POST', cookie, origin: appOrigin,
      body: { ordinal: 1, selectedChoices: [0] },
    });
    assert.equal(answer.status, 200);

    // Leaving the quiz page sends no completion or cancellation request.
    assert.deepEqual(await readProgress(cookie), initialProgress);
    const newAttemptId = await startAttempt(cookie);
    assert.notEqual(newAttemptId, oldAttemptId);
    const { rows } = await pool.query(
      'SELECT id, status FROM quiz_attempts WHERE user_id = $1 AND skill_id = $2',
      [account.id, fixtures.skillId],
    );
    assert.deepEqual(new Map(rows.map(({ id, status }) => [id, status])), new Map([
      [oldAttemptId, 'cancelled'],
      [newAttemptId, 'in_progress'],
    ]));

    const oldAttempt = await api(`/api/quizzes/attempts/${oldAttemptId}`, { cookie });
    assert.equal(oldAttempt.status, 404);
    const oldCompletion = await finalize(cookie, oldAttemptId);
    assert.equal(oldCompletion.status, 404);
    assert.deepEqual(await readProgress(cookie), initialProgress);
  });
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
    assert.ok(spec.paths['/api/quizzes/attempts'].post);
    assert.ok(spec.paths['/api/quizzes/attempts/{attemptId}'].get);
    assert.ok(spec.paths['/api/quizzes/attempts/{attemptId}/answers'].post);
    assert.ok(spec.paths['/api/quizzes/attempts/{attemptId}/complete'].post);
    assert.ok(spec.paths['/api/quizzes/attempts/{attemptId}/result'].get);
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
    assert.match(sourceData.content, /quizzesRouter/u);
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
    assert.equal(data.items.length, 10);
    assert.deepEqual(data.items.map((item) => item.id), [
      'first-steps',
      'exploration-start',
      'steady-growth',
      'keep-improving',
      'skill-adventurer',
      'learning-milestone',
      'steady-practice',
      'skilled-practitioner',
      'frontend-expert',
      'skill-tree-complete',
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

    const xpMember = await createMember('xp-balance');
    const xpOtherMember = await createMember('xp-other-balance');
    const xpLogin = await api('/api/auth/login', {
      method: 'POST',
      origin: appOrigin,
      body: { email: xpMember.email, password },
    });
    assert.equal(xpLogin.status, 200);
    const xpCookie = cookieFrom(xpLogin, 'sid');
    const emptyBalance = await api('/api/me/xp', { cookie: xpCookie });
    assert.equal(emptyBalance.status, 200);
    assert.deepEqual((await emptyBalance.json()).data, { totalXp: '0' });

    const ledgerRows = [
      [randomUUID(), xpMember.id, 30],
      [randomUUID(), xpMember.id, 20],
      [randomUUID(), xpOtherMember.id, 91],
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

    const spoofedUserId = await api(`/api/me/xp?userId=${xpOtherMember.id}`, { cookie: xpCookie });
    assert.equal(spoofedUserId.status, 200);
    assert.deepEqual((await spoofedUserId.json()).data, { totalXp: '50' });

    const otherLogin = await api('/api/auth/login', {
      method: 'POST',
      origin: appOrigin,
      body: { email: xpOtherMember.email, password },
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
    const htmlNode = catalogData.skills.find((skill) => skill.skillId === 'H01');
    assert.equal(htmlNode?.unitId, '01');
    assert.equal(htmlNode?.nodeType, 'lesson');
    assert.equal(htmlNode?.firstPassXp, 100);
    assert.equal(htmlNode?.requiredQuestionCount, 5);
    assert.ok(Number.isSafeInteger(htmlNode?.availableQuestionCount));
    const htmlCategory = catalogData.categories.find((category) => category.id === htmlNode?.categoryId);
    assert.equal(typeof htmlCategory?.goal, 'string');
    assert.equal(typeof htmlCategory?.intro, 'string');
    const unitIdsByCategory = {
      html: ['01', '02', '03', '04'],
      css: ['01', '02', '03', '04', '05', '06'],
      javascript: ['01', '02', '03', '04', '05', '06'],
      react: ['01', '02', '03', '04', '05', '06'],
      git: ['01', '02', '03', '04'],
    };
    for (const [categoryId, unitIds] of Object.entries(unitIdsByCategory)) {
      const category = catalogData.categories.find((item) => item.id === categoryId);
      assert.deepEqual(category?.units.map((unit) => unit.id), unitIds);
      assert.ok(
        catalogData.skills
          .filter((skill) => skill.categoryId === categoryId)
          .every((skill) => unitIds.includes(skill.unitId)),
      );
    }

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
    assert.equal(awardCount.rows[0].count, 0);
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
    assert.ok(achievementItems.every((item) => item.status === 'locked'));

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
    const catalog = await api('/api/skills');
    const catalogSkill = (await catalog.json()).data.skills.find((skill) => skill.skillId === fixtures.skillId);
    assert.equal(catalogSkill.availableQuestionCount, availableData.availableQuestionCount);
    assert.equal(catalogSkill.requiredQuestionCount, availableData.requiredQuestionCount);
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

  await t.test('member can complete a published node quiz and see its first-pass XP settle', async (t) => {
    const quizEmail = `it-quiz-${tag}@example.test`;
    const registration = await api('/api/auth/register', {
      method: 'POST',
      origin: appOrigin,
      body: { email: quizEmail, password },
    });
    assert.equal(registration.status, 201);
    const quizCookie = cookieFrom(registration, 'sid');
    const registeredMember = await api('/api/me', { cookie: quizCookie });
    assert.equal(registeredMember.status, 200);
    const quizMemberId = (await registeredMember.json()).data.userId;
    fixtures.userIds.push(quizMemberId);
    const onboarding = await api('/api/me/profile', {
      method: 'PATCH',
      cookie: quizCookie,
      origin: appOrigin,
      body: { username: `Quiz_${tag.slice(0, 6)}`, avatarId: 'avatar-02' },
    });
    assert.equal(onboarding.status, 200);

    // One branch opens immediately, while another still needs H02 as well.
    await pool.query(
      `INSERT INTO skill_prerequisites (skill_id, prerequisite_skill_id)
       VALUES ('C01', 'H01'), ('J01', 'H01'), ('J01', 'H02')`,
    );
    t.after(() => pool.query(
      `DELETE FROM skill_prerequisites
       WHERE (skill_id, prerequisite_skill_id) IN (('C01', 'H01'), ('J01', 'H01'), ('J01', 'H02'))`,
    ));

    const initialProgress = await api('/api/progress', { cookie: quizCookie });
    assert.deepEqual((await initialProgress.json()).data.completedSkillIds, []);
    const initiallyLockedH02 = await api('/api/skills/H02/quiz-availability', { cookie: quizCookie });
    assert.equal(initiallyLockedH02.status, 200);
    assert.deepEqual((await initiallyLockedH02.json()).data.missingPrerequisiteSkillIds, ['H01']);
    const initiallyLockedH03 = await api('/api/skills/H03/quiz-availability', { cookie: quizCookie });
    assert.deepEqual((await initiallyLockedH03.json()).data.missingPrerequisiteSkillIds, ['H02']);
    const catalogBeforeAdminQuestion = await api('/api/skills', { cookie: quizCookie });
    assert.equal(catalogBeforeAdminQuestion.status, 200);
    const h01QuestionCountBefore = (await catalogBeforeAdminQuestion.json()).data.skills
      .find((skill) => skill.skillId === 'H01').availableQuestionCount;

    const adminLogin = await api('/api/admin/auth/login', {
      method: 'POST',
      origin: appOrigin,
      body: { username: admin.username, password },
    });
    assert.equal(adminLogin.status, 200);
    adminCookie = cookieFrom(adminLogin, 'admin_sid');
    const adminPrompt = 'Admin-published H01 flow fixture ' + tag;
    const adminQuestion = await api('/api/admin/questions', {
      method: 'POST',
      cookie: adminCookie,
      origin: appOrigin,
      body: {
        skillId: 'H01',
        prompt: adminPrompt,
        answerMode: 'single',
        choices: ['以 HTML 結構標記標題', '以 CSS 設定標題色彩', '以 JavaScript 處理點擊'],
        correctChoices: [0],
        choiceExplanations: [
          '正確；H01 區分結構、樣式與行為，標題結構由 HTML 標記。',
          'CSS 管理呈現樣式，並非建立標題結構的主要工具。',
          'JavaScript 處理互動行為，這題沒有互動需求。',
        ],
        explanation: '題目對應 H01 的 HTML 結構概念；新增題目應保留在指定的 skillId。',
        difficulty: 'beginner',
        status: 'published',
      },
    });
    assert.equal(adminQuestion.status, 201);
    const adminQuestionRow = await pool.query(
      'SELECT id::text AS id FROM questions WHERE skill_id = $1 AND prompt = $2',
      ['H01', adminPrompt],
    );
    assert.equal(adminQuestionRow.rowCount, 1);
    fixtures.questionIds.push(adminQuestionRow.rows[0].id);
    const catalog = await api('/api/skills');
    const htmlNode = (await catalog.json()).data.skills.find((skill) => skill.skillId === 'H01');
    assert.equal(htmlNode.nodeType, 'lesson');
    assert.equal(htmlNode.availableQuestionCount, h01QuestionCountBefore + 1);
    assert.equal(htmlNode.requiredQuestionCount, 5);
    assert.equal(htmlNode.tutorial.skillId, 'H01');
    assert.ok(htmlNode.tutorial.lessons.length >= 3);
    assert.ok(htmlNode.tutorial.keyTerms.some((term) => term.english && term.chinese));
    assert.ok(htmlNode.tutorial.sourceRefs.length > 0);
    const publishedH01Questions = await listPublishedQuestionsForSkill(pool, 'H01');
    assert.ok(publishedH01Questions.some((question) => question.id === adminQuestionRow.rows[0].id));
    const idempotencyKey = randomUUID();
    const started = await api('/api/quizzes/attempts', {
      method: 'POST',
      cookie: quizCookie,
      origin: appOrigin,
      headers: { 'Idempotency-Key': idempotencyKey },
      body: { skillId: 'H01' },
    });
    assert.equal(started.status, 201);
    const attempt = (await started.json()).data;
    assert.equal(attempt.skillId, 'H01');
    assert.equal(attempt.totalCount, 5);

    const repeatedStart = await api('/api/quizzes/attempts', {
      method: 'POST',
      cookie: quizCookie,
      origin: appOrigin,
      headers: { 'Idempotency-Key': idempotencyKey },
      body: { skillId: 'H01' },
    });
    assert.equal(repeatedStart.status, 200);
    assert.equal((await repeatedStart.json()).data.attemptId, attempt.attemptId);

    async function answerAllCorrect(attemptId) {
      const choices = await pool.query(
        'SELECT ordinal, correct_choices_snapshot AS "correctChoices" '
          + 'FROM quiz_attempt_questions WHERE attempt_id = $1 ORDER BY ordinal',
        [attemptId],
      );
      assert.equal(choices.rowCount, 5);
      for (const question of choices.rows) {
        const answer = await api('/api/quizzes/attempts/' + attemptId + '/answers', {
          method: 'POST',
          cookie: quizCookie,
          origin: appOrigin,
          body: { ordinal: question.ordinal, selectedChoices: [question.correctChoices[0]] },
        });
        assert.equal(answer.status, 200);
        assert.deepEqual((await answer.json()).data.answer, { selectedChoices: question.correctChoices });
      }
    }

    const snapshot = await api('/api/quizzes/attempts/' + attempt.attemptId, { cookie: quizCookie });
    assert.equal(snapshot.status, 200);
    const snapshotQuestions = (await snapshot.json()).data.questions;
    assert.equal(snapshotQuestions.length, 5);
    for (const question of snapshotQuestions) {
      assert.equal(question.choices.length, 3);
      assert.ok(publishedH01Questions.some((published) => published.prompt === question.prompt));
    }
    await answerAllCorrect(attempt.attemptId);
    const completed = await api('/api/quizzes/attempts/' + attempt.attemptId + '/complete', {
      method: 'POST',
      cookie: quizCookie,
      origin: appOrigin,
    });
    assert.equal(completed.status, 200);
    const firstPass = (await completed.json()).data;
    assert.equal(firstPass.passed, true);
    assert.deepEqual(firstPass.newlyUnlockedSkills.map((skill) => skill.skillId).sort(), ['C01', 'H02']);
    assert.ok(firstPass.newlyUnlockedSkills[0].title);

    const anonymousResult = await api('/api/quizzes/attempts/' + attempt.attemptId + '/result');
    assert.equal(anonymousResult.status, 401);
    const postedResult = await api('/api/quizzes/attempts/' + attempt.attemptId + '/result', { cookie: quizCookie });
    assert.equal(postedResult.status, 200);
    const postedData = (await postedResult.json()).data;
    assert.equal(postedData.xpStatus, 'completed');
    assert.equal(postedData.xpAmount, 100);
    assert.equal(postedData.questions.length, 5);
    assert.ok(postedData.questions.every((question) => question.choiceExplanations.length === 3));
    const repeatedCompletion = await api('/api/quizzes/attempts/' + attempt.attemptId + '/complete', {
      method: 'POST',
      cookie: quizCookie,
      origin: appOrigin,
    });
    assert.equal(repeatedCompletion.status, 200);
    assert.deepEqual((await repeatedCompletion.json()).data.newlyUnlockedSkills, []);

    const firstPassLedger = await pool.query(
      `SELECT ledger.amount, event.attempts
       FROM xp_ledger AS ledger
       JOIN xp_outbox AS event USING (event_id)
       WHERE event.user_id = $1 AND event.source_type = 'quiz_attempt' AND event.source_id = $2`,
      [quizMemberId, attempt.attemptId],
    );
    assert.deepEqual(firstPassLedger.rows, [{ amount: 100, attempts: 1 }]);
    const h01Level = await pool.query('SELECT level FROM member_profiles WHERE user_id = $1', [quizMemberId]);
    assert.equal(h01Level.rows[0].level, 2);

    const progressAfterH01 = await api('/api/progress', { cookie: quizCookie });
    assert.deepEqual((await progressAfterH01.json()).data.completedSkillIds, ['H01']);
    const unlockedH02 = await api('/api/skills/H02/quiz-availability', { cookie: quizCookie });
    assert.equal(unlockedH02.status, 200);
    assert.equal((await unlockedH02.json()).data.available, true);
    const stillLockedH03 = await api('/api/skills/H03/quiz-availability', { cookie: quizCookie });
    assert.deepEqual((await stillLockedH03.json()).data.missingPrerequisiteSkillIds, ['H02']);

    const h02Started = await api('/api/quizzes/attempts', {
      method: 'POST',
      cookie: quizCookie,
      origin: appOrigin,
      headers: { 'Idempotency-Key': randomUUID() },
      body: { skillId: 'H02' },
    });
    assert.equal(h02Started.status, 201);
    const h02Attempt = (await h02Started.json()).data;
    assert.equal(h02Attempt.skillId, 'H02');
    assert.equal(h02Attempt.totalCount, 5);
    const h02Snapshot = await api('/api/quizzes/attempts/' + h02Attempt.attemptId, { cookie: quizCookie });
    assert.equal(h02Snapshot.status, 200);
    assert.equal((await h02Snapshot.json()).data.questions.length, 5);
    await answerAllCorrect(h02Attempt.attemptId);
    const h02Completed = await api('/api/quizzes/attempts/' + h02Attempt.attemptId + '/complete', {
      method: 'POST',
      cookie: quizCookie,
      origin: appOrigin,
    });
    assert.equal(h02Completed.status, 200);
    const h02Result = (await h02Completed.json()).data;
    assert.equal(h02Result.passed, true);
    assert.deepEqual(h02Result.newlyUnlockedSkills.map((skill) => skill.skillId).sort(), ['H03', 'J01']);

    const progressAfterH02 = await api('/api/progress', { cookie: quizCookie });
    assert.deepEqual((await progressAfterH02.json()).data.completedSkillIds, ['H01', 'H02']);
    const unlockedH03 = await api('/api/skills/H03/quiz-availability', { cookie: quizCookie });
    assert.equal(unlockedH03.status, 200);
    assert.equal((await unlockedH03.json()).data.available, true);

    const memberXp = await api('/api/me/xp', { cookie: quizCookie });
    assert.deepEqual((await memberXp.json()).data, { totalXp: '200' });
    const h02Level = await pool.query('SELECT level FROM member_profiles WHERE user_id = $1', [quizMemberId]);
    assert.equal(h02Level.rows[0].level, 2);
    const adminMemberDetails = await api(`/api/admin/members/${quizMemberId}`, { cookie: adminCookie });
    assert.equal(adminMemberDetails.status, 200);
    const adminMemberData = (await adminMemberDetails.json()).data;
    assert.equal(adminMemberData.xp, '200');
    assert.equal(adminMemberData.level, 2);
  });

  await t.test('admin member actions use admin session and suspend invalidates member session', async () => {
    const login = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: admin.username, password },
    });
    assert.equal(login.status, 200);
    adminCookie = cookieFrom(login, 'admin_sid');

    const adminSkillId = fixtures.skillId + '-admin';
    fixtures.extraSkillIds.push(adminSkillId);
    const nextSkillOrder = await pool.query(
      'SELECT COALESCE(max(sort_order), 0) + 1 AS value FROM skills WHERE category_id = $1',
      [fixtures.categoryId],
    );
    await pool.query(
      "INSERT INTO skills(id, category_id, unit_id, title, catalog_version, sort_order, node_type) "
        + "VALUES ($1, $2, '01', $3, $4, $5, 'lesson')",
      [adminSkillId, fixtures.categoryId, 'Admin integration ' + tag, activeCatalogVersion, nextSkillOrder.rows[0].value],
    );
    const invalidPublishedQuestion = await api('/api/admin/questions', {
      method: 'POST',
      cookie: adminCookie,
      origin: appOrigin,
      body: {
        skillId: adminSkillId,
        prompt: 'Unsupported published format ' + tag,
        answerMode: 'multiple',
        choices: ['A', 'B', 'C'],
        correctChoices: [0, 1],
        choiceExplanations: ['正確一', '正確二', '錯誤'],
        explanation: '測試題目解析',
        difficulty: 'beginner',
        status: 'published',
      },
    });
    assert.equal(invalidPublishedQuestion.status, 400);
    assert.match((await invalidPublishedQuestion.json()).error.fields.status, /三選一單選/u);

    const createdQuestion = await api('/api/admin/questions', {
      method: 'POST',
      cookie: adminCookie,
      origin: appOrigin,
      body: {
        skillId: adminSkillId,
        prompt: 'Published admin question ' + tag,
        answerMode: 'single',
        choices: ['正確', '錯誤一', '錯誤二'],
        correctChoices: [0],
        choiceExplanations: ['符合節點規則。', '此選項與題意不符。', '此選項與題意不符。'],
        explanation: '題目對應到明確的技能節點和概念。',
        difficulty: 'beginner',
        status: 'published',
      },
    });
    assert.equal(createdQuestion.status, 201);
    const createdData = (await createdQuestion.json()).data;
    assert.equal(createdData.skillId, adminSkillId);
    assert.equal(createdData.status, 'published');
    const adminQuestionAvailability = await api(
      '/api/skills/' + adminSkillId + '/quiz-availability',
      { cookie: memberCookie },
    );
    assert.equal(adminQuestionAvailability.status, 200);
    assert.equal((await adminQuestionAvailability.json()).data.availableQuestionCount, 1);
    const adminQuestionBank = await listPublishedQuestionsForSkill(pool, adminSkillId);
    assert.equal(adminQuestionBank.length, 1);
    assert.equal(adminQuestionBank[0].skillId, adminSkillId);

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

  await t.test('admin anonymizes a member while retaining learning history and XP', async () => {
    const deletedMember = await createMember('anonymize');
    const oldSession = await loginMember(deletedMember);
    await pool.query(
      `INSERT INTO member_auth_identities(user_id, provider, provider_subject, email_at_link)
       VALUES ($1, 'google', $2, $3)`,
      [deletedMember.id, `google-${tag}`, deletedMember.email],
    );
    await pool.query(
      `INSERT INTO email_tokens(user_id, token_hash, purpose, expires_at)
       VALUES ($1, $2, 'reset_password', now() + interval '1 hour')`,
      [deletedMember.id, createHash('sha256').update(`token-${tag}`).digest('hex')],
    );
    await pool.query(
      `INSERT INTO auth_rate_limits(scope, subject_hash, failure_count, updated_at)
       VALUES ('member_login', $1, 1, now()), ('password_reset', $2, 0, now()), ('email_verify', $3, 0, now())`,
      [
        hashRateLimitSubject('member_login', deletedMember.email),
        hashRateLimitSubject('password_reset', deletedMember.email),
        hashRateLimitSubject('email_verify', deletedMember.email),
      ],
    );
    await pool.query(
      `INSERT INTO member_notifications(id, user_id, type, event_key, title, message)
       VALUES ($1, $2, 'achievement_earned', $3, 'achievement-test', 'achievement fixture')`,
      [randomUUID(), deletedMember.id, `delete-test-${tag}`],
    );

    const attemptId = randomUUID();
    const skill = await pool.query('SELECT title FROM skills WHERE id = $1', [fixtures.skillId]);
    await pool.query(
      `INSERT INTO quiz_attempts(
         id, user_id, skill_id, catalog_version, status, total_questions,
         skill_title_snapshot, correct_count, passed, completed_at
       ) VALUES ($1, $2, $3, $4, 'completed', 5, $5, 5, true, now())`,
      [attemptId, deletedMember.id, fixtures.skillId, activeCatalogVersion, skill.rows[0].title],
    );
    await pool.query(
      `INSERT INTO user_skill_completions(user_id, skill_id, first_passed_attempt_id)
       VALUES ($1, $2, $3)`,
      [deletedMember.id, fixtures.skillId, attemptId],
    );
    const eventId = randomUUID();
    await pool.query(
      `INSERT INTO xp_outbox(event_id, user_id, source_type, source_id, event_type, amount, status, processed_at)
       VALUES ($1, $2, 'test_anonymize', $3, 'test.award', 100, 'completed', now())`,
      [eventId, deletedMember.id, attemptId],
    );
    await pool.query(
      `INSERT INTO xp_ledger(event_id, user_id, amount, reason)
       VALUES ($1, $2, 100, 'skill.first_pass')`,
      [eventId, deletedMember.id],
    );
    await pool.query('UPDATE member_profiles SET level = 2 WHERE user_id = $1', [deletedMember.id]);
    await pool.query(
      `INSERT INTO member_achievements(user_id, achievement_id, source_type, source_id, rule_version)
       VALUES ($1, 'first-steps', 'xp_ledger', $2, 1)`,
      [deletedMember.id, eventId],
    );

    const deletion = await api(`/api/admin/members/${deletedMember.id}`, {
      method: 'DELETE', cookie: adminCookie, origin: appOrigin,
    });
    assert.equal(deletion.status, 204);
    assert.equal((await api('/api/me', { cookie: oldSession })).status, 401);
    assert.equal((await api(`/api/admin/members/${deletedMember.id}`, { cookie: adminCookie })).status, 404);
    assert.equal((await api(`/api/admin/members/${deletedMember.id}/suspend`, {
      method: 'POST', cookie: adminCookie, origin: appOrigin,
    })).status, 404);
    assert.equal((await api(`/api/admin/members/${deletedMember.id}`, {
      method: 'DELETE', cookie: adminCookie, origin: appOrigin,
    })).status, 404);
    const oldEmailLogin = await api('/api/auth/login', {
      method: 'POST', origin: appOrigin, body: { email: deletedMember.email, password },
    });
    assert.equal(oldEmailLogin.status, 401);
    const deletedForgotPassword = await api('/api/auth/forgot-password', {
      method: 'POST', origin: appOrigin, body: { email: deletedMember.email },
    });
    assert.equal(deletedForgotPassword.status, 200);
    const hiddenMember = await api(`/api/admin/members?keyword=${encodeURIComponent(deletedMember.email)}`, { cookie: adminCookie });
    assert.equal(hiddenMember.status, 200);
    assert.equal((await hiddenMember.json()).data.total, 0);

    const retained = await pool.query(
      `SELECT u.email_normalized, u.password_hash, u.email_verified_at, u.suspended_at, u.deleted_at,
              p.nickname, p.avatar_id, p.route, p.onboarding_completed, p.level,
              (SELECT count(*)::int FROM quiz_attempts WHERE user_id = u.id) AS attempts,
              (SELECT count(*)::int FROM user_skill_completions WHERE user_id = u.id) AS completions,
              (SELECT COALESCE(sum(amount), 0)::int FROM xp_ledger WHERE user_id = u.id) AS xp,
              (SELECT count(*)::int FROM member_achievements WHERE user_id = u.id) AS achievements,
              (SELECT count(*)::int FROM member_auth_identities WHERE user_id = u.id) AS identities,
              (SELECT count(*)::int FROM member_notifications WHERE user_id = u.id) AS notifications,
              (SELECT count(*)::int FROM email_tokens WHERE user_id = u.id) AS tokens,
              (SELECT count(*)::int FROM member_sessions WHERE user_id = u.id) AS sessions
       FROM users u LEFT JOIN member_profiles p ON p.user_id = u.id WHERE u.id = $1`,
      [deletedMember.id],
    );
    const row = retained.rows[0];
    assert.ok(row.email_normalized.startsWith(`deleted-${deletedMember.id}-`));
    assert.ok(row.email_normalized.endsWith('@deleted.invalid'));
    assert.equal(row.password_hash, null);
    assert.equal(row.email_verified_at, null);
    assert.ok(row.suspended_at);
    assert.ok(row.deleted_at);
    assert.equal(row.nickname, null);
    assert.equal(row.avatar_id, null);
    assert.equal(row.route, null);
    assert.equal(row.onboarding_completed, false);
    assert.equal(row.level, 2);
    assert.equal(row.attempts, 1);
    assert.equal(row.completions, 1);
    assert.equal(row.xp, 100);
    assert.equal(row.achievements, 1);
    assert.equal(row.identities, 0);
    assert.equal(row.notifications, 0);
    assert.equal(row.tokens, 0);
    assert.equal(row.sessions, 0);
    const retainedRateLimits = await pool.query(
      `SELECT count(*)::int AS count FROM auth_rate_limits
       WHERE (scope = 'member_login' AND subject_hash = $1)
          OR (scope = 'password_reset' AND subject_hash = $2)
          OR (scope = 'email_verify' AND subject_hash = $3)`,
      [
        hashRateLimitSubject('member_login', deletedMember.email),
        hashRateLimitSubject('password_reset', deletedMember.email),
        hashRateLimitSubject('email_verify', deletedMember.email),
      ],
    );
    assert.equal(retainedRateLimits.rows[0].count, 0);

    const audit = await pool.query(
      `SELECT metadata::text AS metadata FROM admin_audit_log
       WHERE admin_id = $1 AND action = 'member.anonymize' AND target_id = $2
       ORDER BY id DESC LIMIT 1`,
      [fixtures.adminId, deletedMember.id],
    );
    assert.equal(audit.rowCount, 1);
    assert.equal(audit.rows[0].metadata.includes(deletedMember.email), false);
    await pool.query("DELETE FROM admin_audit_log WHERE admin_id = $1 AND action = 'member.anonymize' AND target_id = $2", [fixtures.adminId, deletedMember.id]);

    const reRegistration = await api('/api/auth/register', {
      method: 'POST', origin: appOrigin, body: { email: deletedMember.email, password },
    });
    assert.equal(reRegistration.status, 201);
    const reRegisteredId = (await reRegistration.json()).data.userId;
    assert.notEqual(reRegisteredId, deletedMember.id);
    fixtures.userIds.push(reRegisteredId);
    fixtures.memberEmails.push(deletedMember.email);
  });

  await t.test('admin and writer permissions are enforced for invitations, members, and questions', async () => {
    const editorLogin = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: admin.username, password },
    });
    const editorCookie = cookieFrom(editorLogin, 'admin_sid');
    const editorTeam = await api('/api/admin/team', { cookie: editorCookie });
    assert.equal(editorTeam.status, 200);
    const editorTeamData = (await editorTeam.json()).data;
    assert.ok(editorTeamData.some((account) => account.id === fixtures.ownerId && account.role === 'owner'));
    assert.ok(editorTeamData.some((account) => account.id === fixtures.adminId && account.role === 'admin'));

    const ownerLogin = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: `owner_${tag}`, password },
    });
    const ownerCookie = cookieFrom(ownerLogin, 'admin_sid');
    const team = await api('/api/admin/team', { cookie: ownerCookie });
    assert.equal(team.status, 200);
    const teamData = (await team.json()).data;
    assert.ok(teamData.some((account) => account.id === fixtures.adminId && account.role === 'admin'));
    assert.equal(JSON.stringify(teamData).includes('passwordHash'), false);

    const ascendingQuestions = await api('/api/admin/questions?sortOrder=asc&pageSize=1', { cookie: ownerCookie });
    const descendingQuestions = await api('/api/admin/questions?sortOrder=desc&pageSize=1', { cookie: ownerCookie });
    assert.equal(ascendingQuestions.status, 200);
    assert.equal(descendingQuestions.status, 200);
    const ascendingData = (await ascendingQuestions.json()).data;
    const descendingData = (await descendingQuestions.json()).data;
    assert.equal(ascendingData.pageSize, 1);
    assert.equal(descendingData.pageSize, 1);
    assert.notEqual(ascendingData.items[0]?.id, descendingData.items[0]?.id);
    const filteredQuestions = await api(
      `/api/admin/questions?categoryId=${encodeURIComponent(fixtures.categoryId)}&status=published&sortOrder=asc&pageSize=100`,
      { cookie: ownerCookie },
    );
    assert.equal(filteredQuestions.status, 200);
    assert.ok((await filteredQuestions.json()).data.items.every((question) => (
      question.categoryId === fixtures.categoryId && question.status === 'published'
    )));
    assert.equal((await api('/api/admin/questions?pageSize=101', { cookie: ownerCookie })).status, 400);

    const inviteEmail = `invite-${tag}@example.test`;
    const createdInvite = await api('/api/admin/team/invites', {
      method: 'POST', cookie: ownerCookie, origin: appOrigin,
      body: { email: inviteEmail, role: 'admin' },
    });
    assert.equal(createdInvite.status, 201);
    const inviteData = (await createdInvite.json()).data;
    assert.equal(inviteData.email, inviteEmail);
    assert.equal(inviteData.role, 'admin');
    assert.equal(typeof inviteData.emailSent, 'boolean');
    fixtures.adminInviteIds.push(inviteData.id);

    const pendingInvites = await api('/api/admin/team/invites', { cookie: ownerCookie });
    assert.equal(pendingInvites.status, 200);
    assert.ok((await pendingInvites.json()).data.some((invite) => invite.id === inviteData.id));

    const inviteToken = new URL(inviteData.inviteUrl).searchParams.get('token');
    assert.match(inviteToken, /^[a-f0-9]{64}$/u);
    const inviteDetails = await api(`/api/admin/team/invites/accept?token=${encodeURIComponent(inviteToken)}`);
    assert.equal(inviteDetails.status, 200);
    assert.equal((await inviteDetails.json()).data.email, inviteEmail);
    const acceptedInvite = await api('/api/admin/team/invites/accept', {
      method: 'POST', origin: appOrigin,
      body: { token: inviteToken, username: `invited_${tag}`, password: 'SkillTree2026' },
    });
    assert.equal(acceptedInvite.status, 201);
    const acceptedAdmin = (await acceptedInvite.json()).data;
    assert.equal(acceptedAdmin.role, 'admin');
    fixtures.inviteAdminIds.push(acceptedAdmin.adminId);
    assert.equal((await api(`/api/admin/team/invites/accept?token=${encodeURIComponent(inviteToken)}`)).status, 410);

    const adminMembers = await api('/api/admin/members?keyword=it-', { cookie: editorCookie });
    assert.equal(adminMembers.status, 200);
    const adminQuestionList = await api('/api/admin/questions?pageSize=1', { cookie: editorCookie });
    assert.equal(adminQuestionList.status, 200);
    const adminQuestionWrite = await api('/api/admin/questions', {
      method: 'POST', cookie: editorCookie, origin: appOrigin, body: {},
    });
    assert.equal(adminQuestionWrite.status, 400);
    const statusQuestionBody = {
      skillId: fixtures.skillId,
      prompt: 'Question status permission ' + tag,
      answerMode: 'single',
      choices: ['正確', '錯誤一', '錯誤二'],
      correctChoices: [0],
      choiceExplanations: ['符合題目說明。', '與題意不符。', '與題意不符。'],
      explanation: '測試管理員和作家對題目狀態的權限差異。',
      difficulty: 'beginner',
      status: 'draft',
    };
    const statusQuestionResponse = await api('/api/admin/questions', {
      method: 'POST', cookie: editorCookie, origin: appOrigin, body: statusQuestionBody,
    });
    assert.equal(statusQuestionResponse.status, 201);
    const statusQuestionId = (await statusQuestionResponse.json()).data.id;
    fixtures.questionIds.push(statusQuestionId);
    const adminInviteWriter = await api('/api/admin/team/invites', {
      method: 'POST', cookie: editorCookie, origin: appOrigin,
      body: { email: `writer-by-admin-${tag}@example.test`, role: 'writer' },
    });
    assert.equal(adminInviteWriter.status, 201);
    fixtures.adminInviteIds.push((await adminInviteWriter.json()).data.id);
    const adminInviteAdmin = await api('/api/admin/team/invites', {
      method: 'POST', cookie: editorCookie, origin: appOrigin,
      body: { email: `admin-by-admin-${tag}@example.test`, role: 'admin' },
    });
    assert.equal(adminInviteAdmin.status, 201);
    const adminInviteAdminData = (await adminInviteAdmin.json()).data;
    fixtures.adminInviteIds.push(adminInviteAdminData.id);
    const adminInviteAdminToken = new URL(adminInviteAdminData.inviteUrl).searchParams.get('token');
    const acceptedAdminByAdminResponse = await api('/api/admin/team/invites/accept', {
      method: 'POST', origin: appOrigin,
      body: { token: adminInviteAdminToken, username: `adminby_${tag}`, password: 'SkillTree2026' },
    });
    assert.equal(acceptedAdminByAdminResponse.status, 201);
    const acceptedAdminByAdmin = (await acceptedAdminByAdminResponse.json()).data;
    assert.equal(acceptedAdminByAdmin.role, 'admin');
    fixtures.inviteAdminIds.push(acceptedAdminByAdmin.adminId);
    const addedAdminLogin = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: `adminby_${tag}`, password: 'SkillTree2026' },
    });
    const addedAdminCookie = cookieFrom(addedAdminLogin, 'admin_sid');
    const inviteByAddedAdmin = await api('/api/admin/team/invites', {
      method: 'POST', cookie: addedAdminCookie, origin: appOrigin,
      body: { email: `writer-by-deleted-admin-${tag}@example.test`, role: 'writer' },
    });
    assert.equal(inviteByAddedAdmin.status, 201);
    const inviteByAddedAdminData = (await inviteByAddedAdmin.json()).data;
    fixtures.adminInviteIds.push(inviteByAddedAdminData.id);
    const inviteByAddedAdminToken = new URL(inviteByAddedAdminData.inviteUrl).searchParams.get('token');

    const adminCannotDeleteAdmin = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'DELETE', cookie: editorCookie, origin: appOrigin,
    });
    assert.equal(adminCannotDeleteAdmin.status, 403);
    assert.equal((await adminCannotDeleteAdmin.json()).error.code, 'ADMIN_TEAM_WRITER_ONLY');

    const adminCannotEditAdmin = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: editorCookie, origin: appOrigin, body: { role: 'writer' },
    });
    assert.equal(adminCannotEditAdmin.status, 403);
    assert.equal((await adminCannotEditAdmin.json()).error.code, 'ADMIN_TEAM_WRITER_ONLY');

    const roleChange = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: ownerCookie, origin: appOrigin, body: { role: 'writer' },
    });
    assert.equal(roleChange.status, 200);
    assert.equal((await roleChange.json()).data.role, 'writer');
    const writerLogin = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: `invited_${tag}`, password: 'SkillTree2026' },
    });
    const writerCookie = cookieFrom(writerLogin, 'admin_sid');
    assert.equal((await api('/api/admin/questions', { cookie: writerCookie })).status, 200);
    assert.equal((await api(`/api/admin/members/${member.id}`, {
      method: 'DELETE', cookie: writerCookie, origin: appOrigin,
    })).status, 403);
    const writerQuestionWrite = await api('/api/admin/questions', {
      method: 'POST', cookie: writerCookie, origin: appOrigin, body: {},
    });
    assert.equal(writerQuestionWrite.status, 400);
    const writerCreatePublishedQuestion = await api('/api/admin/questions', {
      method: 'POST', cookie: writerCookie, origin: appOrigin,
      body: { ...statusQuestionBody, prompt: 'Writer cannot publish a new question ' + tag, status: 'published' },
    });
    assert.equal(writerCreatePublishedQuestion.status, 403);
    assert.equal((await writerCreatePublishedQuestion.json()).error.code, 'ADMIN_QUESTION_STATUS_REQUIRED');
    const writerDraftUpdate = await api(`/api/admin/questions/${statusQuestionId}`, {
      method: 'PUT', cookie: writerCookie, origin: appOrigin,
      body: { ...statusQuestionBody, prompt: 'Writer updated question content ' + tag },
    });
    assert.equal(writerDraftUpdate.status, 200);
    assert.equal((await writerDraftUpdate.json()).data.status, 'draft');
    const writerPublishQuestion = await api(`/api/admin/questions/${statusQuestionId}`, {
      method: 'PUT', cookie: writerCookie, origin: appOrigin,
      body: { ...statusQuestionBody, status: 'published' },
    });
    assert.equal(writerPublishQuestion.status, 403);
    assert.equal((await writerPublishQuestion.json()).error.code, 'ADMIN_QUESTION_STATUS_REQUIRED');
    const adminPublishQuestion = await api(`/api/admin/questions/${statusQuestionId}`, {
      method: 'PUT', cookie: editorCookie, origin: appOrigin,
      body: { ...statusQuestionBody, prompt: 'Admin published question ' + tag, status: 'published' },
    });
    assert.equal(adminPublishQuestion.status, 200);
    assert.equal((await adminPublishQuestion.json()).data.status, 'published');
    const writerPublishedEdit = await api(`/api/admin/questions/${statusQuestionId}`, {
      method: 'PUT', cookie: writerCookie, origin: appOrigin,
      body: { ...statusQuestionBody, prompt: 'Writer edited published question content ' + tag, status: 'published' },
    });
    assert.equal(writerPublishedEdit.status, 200);
    assert.equal((await writerPublishedEdit.json()).data.status, 'published');
    const writerUnpublishQuestion = await api(`/api/admin/questions/${statusQuestionId}`, {
      method: 'PUT', cookie: writerCookie, origin: appOrigin,
      body: { ...statusQuestionBody, prompt: 'Writer cannot unpublish ' + tag, status: 'draft' },
    });
    assert.equal(writerUnpublishQuestion.status, 403);
    assert.equal((await writerUnpublishQuestion.json()).error.code, 'ADMIN_QUESTION_STATUS_REQUIRED');
    assert.equal((await api('/api/admin/members', { cookie: writerCookie })).status, 403);
    assert.equal((await api('/api/admin/team/invites', { cookie: writerCookie })).status, 403);
    assert.equal((await api('/api/admin/team', { cookie: writerCookie })).status, 403);
    assert.equal((await api(`/api/admin/team/${fixtures.adminId}`, {
      method: 'PATCH', cookie: writerCookie, origin: appOrigin, body: { disabled: true },
    })).status, 403);
    assert.equal((await api(`/api/admin/team/${fixtures.adminId}`, {
      method: 'DELETE', cookie: writerCookie, origin: appOrigin,
    })).status, 403);

    const revokeEmail = `revoke-${tag}@example.test`;
    const revocable = await api('/api/admin/team/invites', {
      method: 'POST', cookie: ownerCookie, origin: appOrigin,
      body: { email: revokeEmail, role: 'admin' },
    });
    assert.equal(revocable.status, 201);
    const revokeData = (await revocable.json()).data;
    fixtures.adminInviteIds.push(revokeData.id);
    const revoked = await api(`/api/admin/team/invites/${revokeData.id}/revoke`, {
      method: 'POST', cookie: ownerCookie, origin: appOrigin,
    });
    assert.equal(revoked.status, 200);
    const revokeToken = new URL(revokeData.inviteUrl).searchParams.get('token');
    assert.equal((await api(`/api/admin/team/invites/accept?token=${encodeURIComponent(revokeToken)}`)).status, 410);

    const invalidRoleChange = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: ownerCookie, origin: appOrigin, body: { role: 'owner' },
    });
    assert.equal(invalidRoleChange.status, 400);

    const ownerRoleChange = await api(`/api/admin/team/${fixtures.ownerId}`, {
      method: 'PATCH', cookie: editorCookie, origin: appOrigin, body: { role: 'writer' },
    });
    assert.equal(ownerRoleChange.status, 400);
    assert.equal((await ownerRoleChange.json()).error.fields.account, '最高權限管理員帳號不能修改');
    const ownerDelete = await api(`/api/admin/team/${fixtures.ownerId}`, {
      method: 'DELETE', cookie: editorCookie, origin: appOrigin,
    });
    assert.equal(ownerDelete.status, 400);
    assert.equal((await ownerDelete.json()).error.fields.account, '最高權限管理員帳號不能刪除');

    const selfRoleChange = await api(`/api/admin/team/${fixtures.adminId}`, {
      method: 'PATCH', cookie: editorCookie, origin: appOrigin, body: { role: 'writer' },
    });
    assert.equal(selfRoleChange.status, 400);
    const selfDelete = await api(`/api/admin/team/${fixtures.adminId}`, {
      method: 'DELETE', cookie: editorCookie, origin: appOrigin,
    });
    assert.equal(selfDelete.status, 400);
    assert.equal((await selfDelete.json()).error.fields.account, '目前登入的管理員不能刪除自己的帳號');

    const adminDisabled = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: editorCookie, origin: appOrigin, body: { disabled: true },
    });
    assert.equal(adminDisabled.status, 200);
    assert.ok((await adminDisabled.json()).data.disabledAt);
    const adminEnabled = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: editorCookie, origin: appOrigin, body: { disabled: false },
    });
    assert.equal(adminEnabled.status, 200);
    assert.equal((await adminEnabled.json()).data.disabledAt, null);

    const ownerPromotedAdmin = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: ownerCookie, origin: appOrigin, body: { role: 'admin' },
    });
    assert.equal(ownerPromotedAdmin.status, 200);
    assert.equal((await ownerPromotedAdmin.json()).data.role, 'admin');
    const adminCannotDisableAdmin = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: editorCookie, origin: appOrigin, body: { disabled: true },
    });
    assert.equal(adminCannotDisableAdmin.status, 403);
    assert.equal((await adminCannotDisableAdmin.json()).error.code, 'ADMIN_TEAM_WRITER_ONLY');

    const ownerDemotedWriter = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'PATCH', cookie: ownerCookie, origin: appOrigin, body: { role: 'writer' },
    });
    assert.equal(ownerDemotedWriter.status, 200);
    const deletedWriterLogin = await api('/api/admin/auth/login', {
      method: 'POST', origin: appOrigin,
      body: { username: `invited_${tag}`, password: 'SkillTree2026' },
    });
    const deletedWriterCookie = cookieFrom(deletedWriterLogin, 'admin_sid');
    const deletedWriter = await api(`/api/admin/team/${acceptedAdmin.adminId}`, {
      method: 'DELETE', cookie: editorCookie, origin: appOrigin,
    });
    assert.equal(deletedWriter.status, 200);
    const deletedWriterData = (await deletedWriter.json()).data;
    assert.equal(deletedWriterData.deleted, true);
    assert.equal(deletedWriterData.role, 'writer');
    assert.equal((await api('/api/admin/me', { cookie: deletedWriterCookie })).status, 401);

    const deletedAdmin = await api(`/api/admin/team/${acceptedAdminByAdmin.adminId}`, {
      method: 'DELETE', cookie: ownerCookie, origin: appOrigin,
    });
    assert.equal(deletedAdmin.status, 200);
    assert.equal((await api(`/api/admin/team/invites/accept?token=${encodeURIComponent(inviteByAddedAdminToken)}`)).status, 410);
    assert.equal((await api('/api/admin/me', { cookie: addedAdminCookie })).status, 401);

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


test('quiz drafts can be revised without feedback and lock only at final completion', async () => {
  const draftMember = await createMember('draft');
  const draftCookie = await loginMember(draftMember);
  const strangerCookie = await loginMember(await createMember('stranger'));
  for (const correctCount of [3, 4]) {
    const skillId = await createFinalizeSkill(80 + correctCount);
    const start = await api('/api/quizzes/attempts', {
      method: 'POST', cookie: draftCookie, origin: appOrigin,
      headers: { 'Idempotency-Key': randomUUID() }, body: { skillId },
    });
    assert.equal(start.status, 201);
    const { attemptId } = (await start.json()).data;
    const answersUrl = `/api/quizzes/attempts/${attemptId}/answers`;
    const save = (ordinal, choice, cookie = draftCookie) => api(answersUrl, {
      method: 'POST', cookie, origin: appOrigin, body: { ordinal, selectedChoices: [choice] },
    });
    const readSnapshot = async () => {
      const response = await api(`/api/quizzes/attempts/${attemptId}`, { cookie: draftCookie });
      assert.equal(response.status, 200);
      const data = (await response.json()).data;
      for (const question of data.questions) {
        for (const field of ['correctChoices', 'correctChoice', 'explanation', 'choiceExplanations', 'isCorrect']) {
          assert.equal(Object.hasOwn(question, field), false);
        }
        if (question.answer) assert.deepEqual(Object.keys(question.answer), ['selectedChoices']);
      }
      return data;
    };
    assert.equal((await save(1, 1, strangerCookie)).status, 404);
    for (const invalidIndex of [3, 4]) {
      const invalid = await save(1, invalidIndex);
      assert.equal(invalid.status, 400);
      assert.equal((await invalid.json()).error.fields.selectedChoices, '必須包含一個 0~2 的整數索引');
    }
    // Non-contiguous saves and repeated edits are valid, and reveal no correctness.
    assert.deepEqual((await (await save(3, 1)).json()).data, { ordinal: 3, answer: { selectedChoices: [1] } });
    assert.equal((await readSnapshot()).answeredCount, 1);
    assert.equal((await finalize(draftCookie, attemptId)).status, 409);
    assert.equal((await api(`/api/quizzes/attempts/${attemptId}/result`, { cookie: draftCookie })).status, 409);
    for (let ordinal = 1; ordinal <= 5; ordinal++) {
      assert.equal((await save(ordinal, 1)).status, 200);
      const choice = ordinal <= correctCount ? 0 : 1;
      const saved = await save(ordinal, choice);
      assert.equal(saved.status, 200);
      assert.deepEqual((await saved.json()).data.answer, { selectedChoices: [choice] });
    }
    const restored = await readSnapshot();
    assert.equal(restored.answeredCount, 5);
    assert.deepEqual(restored.questions.map((q) => q.answer.selectedChoices[0]), [0, 0, 0, correctCount === 4 ? 0 : 1, 1]);
    const completed = await finalize(draftCookie, attemptId);
    assert.equal(completed.status, 200);
    const result = (await completed.json()).data;
    assert.equal(result.correctCount, correctCount);
    assert.equal(result.passed, correctCount === 4);
    assert.equal((await save(1, 2)).status, 409);
    const repeated = await finalize(draftCookie, attemptId);
    assert.equal(repeated.status, 200);
    assert.equal((await repeated.json()).data.correctCount, correctCount);
    const published = await api(`/api/quizzes/attempts/${attemptId}/result`, { cookie: draftCookie });
    assert.equal(published.status, 200);
    const final = (await published.json()).data;
    assert.equal(final.questions.filter((q) => q.answer.isCorrect).length, correctCount);
    assert.ok(final.questions.every((q) => q.correctChoices.length === 1 && q.explanation && q.choiceExplanations.length === 3));
    const events = await pool.query('SELECT count(*)::int AS count FROM xp_outbox WHERE source_id = $1', [attemptId]);
    assert.equal(events.rows[0].count, correctCount === 4 ? 1 : 0);
  }
});
