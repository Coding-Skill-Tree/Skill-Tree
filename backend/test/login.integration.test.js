import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { pool, closePool } from '../src/db/pool.js';
import { hashPassword, verifyPassword } from '../src/lib/password.js';
import { assertLoginNotBlocked, hashRateLimitSubject, recordLoginFailure } from '../src/services/auth-rate-limit.js';

const tag = randomUUID().replaceAll('-', '').slice(0, 16);
const emailFor = (label) => `login-${label}-${tag}@example.test`;
const labels = ['ok', 'wrong', 'nobody', 'locked', 'clear', 'cooldown'];
const password = 'SkillTree9';
const badPassword = 'Wrong1234';
const appOrigin = 'http://localhost:5173';
let server;
let baseUrl;

function api(path, { method = 'GET', body, cookie } = {}) {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Origin: appOrigin, ...(cookie && { Cookie: cookie }) },
    body: body && JSON.stringify(body),
  });
}

function login(label, attempt = password) {
  return api('/api/auth/login', { method: 'POST', body: { email: emailFor(label), password: attempt } });
}

async function createMember(label) {
  const result = await pool.query(
    'INSERT INTO users(email_normalized, password_hash, email_verified_at) VALUES ($1, $2, now()) RETURNING id',
    [emailFor(label), await hashPassword(password)],
  );
  await pool.query('INSERT INTO member_profiles(user_id) VALUES ($1)', [result.rows[0].id]);
  return result.rows[0].id;
}

async function sessionCount(userId) {
  const result = await pool.query('SELECT count(*)::int AS count FROM member_sessions WHERE user_id = $1', [userId]);
  return result.rows[0].count;
}

before(async () => {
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
    await pool.query('DELETE FROM users WHERE email_normalized LIKE $1', [`login-%-${tag}@example.test`]);
    await pool.query('DELETE FROM auth_rate_limits WHERE subject_hash = ANY($1::char(64)[])', [
      labels.map((label) => hashRateLimitSubject('member_login', emailFor(label))),
    ]);
  } finally {
    await closePool();
  }
});

test('login creates a session that /me reads and logout removes', async () => {
  const id = await createMember('ok');
  const response = await login('ok');
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie').split(';', 1)[0];
  assert.match(cookie, /^sid=.+/u);
  assert.equal(await sessionCount(id), 1);

  const me = await api('/api/me', { cookie });
  assert.equal((await me.json()).data.email, emailFor('ok'));

  const logout = await api('/api/auth/logout', { method: 'POST', cookie });
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get('set-cookie'), /^sid=;/u);
  assert.equal(await sessionCount(id), 0);
  assert.equal((await api('/api/me', { cookie })).status, 401);
});

test('wrong password and unknown email are rejected the same way', async () => {
  const id = await createMember('wrong');
  for (const response of [await login('wrong', badPassword), await login('nobody')]) {
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, 'INVALID_CREDENTIALS');
    assert.equal(response.headers.get('set-cookie'), null);
  }
  assert.equal(await sessionCount(id), 0);
});

// 以下兩個測試假設 LOGIN_MAX_FAILURES 為預設值 5。
test('sixth attempt is blocked even with the right password', async () => {
  await createMember('locked');
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal((await login('locked', badPassword)).status, 401);
  }
  const response = await login('locked');
  assert.equal(response.status, 429);
  assert.equal((await response.json()).error.code, 'TOO_MANY_ATTEMPTS');
});

test('lock is released after the cooldown', async () => {
  const subject = hashRateLimitSubject('member_login', emailFor('cooldown'));
  for (let attempt = 0; attempt < 5; attempt += 1) await recordLoginFailure('member_login', subject);
  await assert.rejects(assertLoginNotBlocked('member_login', subject), { status: 429 });

  await pool.query("UPDATE auth_rate_limits SET blocked_until = now() - interval '1 second' WHERE subject_hash = $1", [subject]);
  await assertLoginNotBlocked('member_login', subject);
});

test('successful login clears earlier failures', async () => {
  await createMember('clear');
  const subject = hashRateLimitSubject('member_login', emailFor('clear'));
  const failureRows = async () => (await pool.query('SELECT 1 FROM auth_rate_limits WHERE subject_hash = $1', [subject])).rowCount;

  await login('clear', badPassword);
  assert.equal(await failureRows(), 1);
  assert.equal((await login('clear')).status, 200);
  assert.equal(await failureRows(), 0);
});

test('password verification accepts only the original password', async () => {
  const hash = await hashPassword(password);
  assert.notEqual(hash, password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword(badPassword, hash), false);
});
