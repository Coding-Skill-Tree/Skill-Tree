import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { pool, closePool } from '../src/db/pool.js';
import { verifyPassword } from '../src/lib/password.js';
import { validateRegistration } from '../src/lib/validation.js';

const tag = randomUUID().replaceAll('-', '').slice(0, 16);
const emailFor = (label) => `register-${label}-${tag}@example.test`;
const password = 'SkillTree9';
const appOrigin = 'http://localhost:5173';
let server;
let baseUrl;

// 清空 SMTP 設定，歡迎信只會印在 console，不會真的寄出。
for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM']) process.env[key] = '';

function register(email, attempt = password) {
  return fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: appOrigin },
    body: JSON.stringify({ email, password: attempt }),
  });
}

async function account(label) {
  const result = await pool.query(
    `SELECT u.password_hash AS "passwordHash",
            (SELECT count(*)::int FROM member_profiles p WHERE p.user_id = u.id) AS profiles,
            (SELECT count(*)::int FROM member_sessions s WHERE s.user_id = u.id) AS sessions
     FROM users u WHERE u.email_normalized = $1`,
    [emailFor(label)],
  );
  return result.rows[0];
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
    await pool.query('DELETE FROM users WHERE email_normalized LIKE $1', [`register-%-${tag}@example.test`]);
  } finally {
    await closePool();
  }
});

test('registration stores a hashed password, profile and session, and sends a welcome email', async (t) => {
  const info = t.mock.method(console, 'info', () => {});
  const response = await register(emailFor('new'));
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.nextStep, '/onboarding');
  assert.match(response.headers.get('set-cookie'), /^sid=/u);

  const row = await account('new');
  assert.notEqual(row.passwordHash, password);
  assert.equal(await verifyPassword(password, row.passwordHash), true);
  assert.deepEqual([row.profiles, row.sessions], [1, 1]);

  const mail = info.mock.calls.find((call) => call.arguments[0] === '[DEV EMAIL]');
  assert.ok(mail, 'welcome email was not requested');
  assert.equal(JSON.parse(mail.arguments[1]).to, emailFor('new'));
});

test('an email that is already registered is rejected, ignoring letter case', async (t) => {
  t.mock.method(console, 'info', () => {});
  await register(emailFor('taken'));
  const response = await register(emailFor('taken').toUpperCase());
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error.code, 'EMAIL_TAKEN');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal((await account('taken')).sessions, 1);
});

test('invalid input creates no account', async () => {
  const response = await register(emailFor('invalid'), 'short1');
  assert.equal(response.status, 400);
  assert.ok((await response.json()).error.fields.password);
  assert.equal(await account('invalid'), undefined);
});

test('registration still succeeds when the welcome email cannot be sent', async (t) => {
  // 指向沒有服務的連接埠，讓寄信失敗。
  Object.assign(process.env, {
    SMTP_HOST: '127.0.0.1', SMTP_PORT: '1', SMTP_USER: 'test', SMTP_PASSWORD: 'test', SMTP_FROM: 'noreply@example.test',
  });
  const logged = t.mock.method(console, 'error', () => {});
  const response = await register(emailFor('mailfail'));
  assert.equal(response.status, 201);
  assert.ok(await account('mailfail'));
  assert.ok(logged.mock.calls.some((call) => call.arguments[0] === 'Welcome email delivery failed'));
});

test('email and password format rules', () => {
  for (const valid of ['abcdefg1', `a1${'b'.repeat(23)}`]) {
    assert.doesNotThrow(() => validateRegistration('member@example.test', valid));
  }
  for (const invalid of ['abcde12', `a1${'b'.repeat(24)}`, 'abcdefgh', '12345678', 'abcdef1!']) {
    assert.throws(() => validateRegistration('member@example.test', invalid), { status: 400 });
  }
  for (const invalid of ['', 'abc', 'a@b', 'test@23.23', 'a@-bad.example', 'a b@example.test']) {
    assert.throws(() => validateRegistration(invalid, password), { status: 400 });
  }
});
