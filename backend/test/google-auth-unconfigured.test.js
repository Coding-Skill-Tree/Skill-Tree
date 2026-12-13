import assert from 'node:assert/strict';
import { test } from 'node:test';

// 獨立成一個檔案：runtimeConfig 載入後即凍結，同一個 process 無法切換設定。
// 設為空字串而不是 delete，避免 dotenv 又從 .env 補回來。
process.env.GOOGLE_CLIENT_ID = '';
const { verifyGoogleCredential } = await import('../src/services/google-auth.js');

test('Google sign-in reports 503 when no client ID is configured', async () => {
  await assert.rejects(verifyGoogleCredential('id-token'), { status: 503, code: 'GOOGLE_NOT_CONFIGURED' });
});
