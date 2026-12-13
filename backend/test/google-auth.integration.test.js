import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { OAuth2Client } from 'google-auth-library';

// runtimeConfig 在 import 時讀取環境變數，所以必須先設定再動態載入。
process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
const { app } = await import('../src/app.js');
const { pool, closePool } = await import('../src/db/pool.js');

const tag = randomUUID().replaceAll('-', '').slice(0, 16);
const emailFor = (label) => `google-${label}-${tag}@example.test`;
const appOrigin = 'http://localhost:5173';
let server;
let baseUrl;

// 不呼叫真正的 Google：credential 直接帶 JSON，當作驗證通過後的 payload。
OAuth2Client.prototype.verifyIdToken = async ({ idToken }) => {
  const payload = JSON.parse(idToken);
  return { getPayload: () => payload };
};

function googleSignIn(label, { subject = `sub-${label}-${tag}`, credential } = {}) {
  return fetch(`${baseUrl}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: appOrigin },
    body: JSON.stringify({
      credential: credential ?? JSON.stringify({ sub: subject, email: emailFor(label), email_verified: true }),
    }),
  });
}

async function accounts(label) {
  const result = await pool.query(
    `SELECT u.id::text AS id, u.password_hash AS "passwordHash", u.email_verified_at AS "emailVerifiedAt",
            (SELECT count(*)::int FROM member_profiles p WHERE p.user_id = u.id) AS profiles,
            (SELECT count(*)::int FROM member_auth_identities i WHERE i.user_id = u.id) AS identities,
            (SELECT count(*)::int FROM member_sessions s WHERE s.user_id = u.id) AS sessions
     FROM users u WHERE u.email_normalized = $1`,
    [emailFor(label)],
  );
  return result.rows;
}

async function createPasswordMember(label) {
  const result = await pool.query(
    `INSERT INTO users(email_normalized, password_hash) VALUES ($1, 'existing-hash') RETURNING id::text AS id`,
    [emailFor(label)],
  );
  const { id } = result.rows[0];
  await pool.query('INSERT INTO member_profiles(user_id) VALUES ($1)', [id]);
  return id;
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
    await pool.query('DELETE FROM users WHERE email_normalized LIKE $1', [`google-%-${tag}@example.test`]);
  } finally {
    await closePool();
  }
});

test('new Google account is registered without a password and gets a session', async () => {
  const response = await googleSignIn('new');
  assert.equal(response.status, 201);
  const { data } = await response.json();
  assert.equal(data.email, emailFor('new'));
  assert.equal(data.isNew, true);
  assert.equal(data.hasPassword, false);
  assert.equal(data.onboardingCompleted, false);
  assert.match(response.headers.get('set-cookie'), /^sid=/u);

  const [account, ...rest] = await accounts('new');
  assert.equal(rest.length, 0);
  assert.equal(account.passwordHash, null);
  assert.ok(account.emailVerifiedAt);
  assert.deepEqual([account.profiles, account.identities, account.sessions], [1, 1, 1]);
});

test('returning Google account signs in without creating another account', async () => {
  const first = await (await googleSignIn('returning')).json();
  const response = await googleSignIn('returning');
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.equal(data.isNew, false);
  assert.equal(data.userId, first.data.userId);

  const rows = await accounts('returning');
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].identities, rows[0].sessions], [1, 2]);
});

test('Google email matching a password account links to it', async () => {
  const id = await createPasswordMember('link');
  const response = await googleSignIn('link');
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.equal(data.userId, id);
  assert.equal(data.isNew, false);
  assert.equal(data.hasPassword, true);

  const rows = await accounts('link');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].passwordHash, 'existing-hash');
  assert.ok(rows[0].emailVerifiedAt);
  assert.equal(rows[0].identities, 1);
});

test('a second Google identity cannot take over a linked account', async () => {
  await googleSignIn('mismatch');
  const response = await googleSignIn('mismatch', { subject: `other-sub-${tag}` });
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error.code, 'GOOGLE_ACCOUNT_MISMATCH');
  assert.equal(response.headers.get('set-cookie'), null);

  const [account] = await accounts('mismatch');
  assert.deepEqual([account.identities, account.sessions], [1, 1]);
});

test('suspended account is refused and nothing is linked', async () => {
  const id = await createPasswordMember('suspended');
  await pool.query('UPDATE users SET suspended_at = now() WHERE id = $1', [id]);
  const response = await googleSignIn('suspended');
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, 'ACCOUNT_SUSPENDED');
  assert.equal(response.headers.get('set-cookie'), null);

  const [account] = await accounts('suspended');
  assert.deepEqual([account.identities, account.sessions], [0, 0]);
});

test('unverified Google email creates no account', async () => {
  const response = await googleSignIn('unverified', {
    credential: JSON.stringify({ sub: `sub-unverified-${tag}`, email: emailFor('unverified'), email_verified: false }),
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, 'GOOGLE_EMAIL_UNVERIFIED');
  assert.equal((await accounts('unverified')).length, 0);
});
