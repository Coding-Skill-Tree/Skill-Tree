import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OAuth2Client } from 'google-auth-library';

// runtimeConfig 在 import 時讀取環境變數，所以必須先設定再動態載入。
process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
const { verifyGoogleCredential } = await import('../src/services/google-auth.js');

function mockPayload(t, payload) {
  return t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({ getPayload: () => payload }));
}

const validPayload = { sub: 'google-sub-1', email: 'Member@Example.TEST', email_verified: true };

test('valid credential returns the subject and normalized email', async (t) => {
  const verify = mockPayload(t, validPayload);
  assert.deepEqual(await verifyGoogleCredential('id-token'), {
    subject: 'google-sub-1',
    email: 'member@example.test',
  });
  assert.deepEqual(verify.mock.calls[0].arguments[0], {
    idToken: 'id-token',
    audience: 'test-client-id.apps.googleusercontent.com',
  });
});

test('malformed credential is rejected without calling Google', async (t) => {
  const verify = mockPayload(t, validPayload);
  for (const credential of [undefined, '', 123, 'x'.repeat(4097)]) {
    await assert.rejects(verifyGoogleCredential(credential), { status: 400, code: 'INVALID_GOOGLE_CREDENTIAL' });
  }
  assert.equal(verify.mock.callCount(), 0);
});

test('credential that fails Google verification is rejected', async (t) => {
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => { throw new Error('bad signature'); });
  await assert.rejects(verifyGoogleCredential('id-token'), { status: 401, code: 'INVALID_GOOGLE_CREDENTIAL' });
});

test('payload without a verified email or subject is rejected', async (t) => {
  for (const payload of [
    { ...validPayload, email_verified: false },
    { ...validPayload, email: undefined },
    { ...validPayload, sub: undefined },
  ]) {
    mockPayload(t, payload);
    await assert.rejects(verifyGoogleCredential('id-token'), { status: 401, code: 'GOOGLE_EMAIL_UNVERIFIED' });
  }
});
