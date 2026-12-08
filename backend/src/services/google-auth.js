import { OAuth2Client } from 'google-auth-library';
import { HttpError } from '../lib/http-error.js';
import { normalizeEmail } from '../lib/validation.js';
import { runtimeConfig } from '../lib/runtime-config.js';

let oauthClient;

// Verifies a Google Identity Services ID token (signature, expiry, audience).
export async function verifyGoogleCredential(credential) {
  if (!runtimeConfig.googleClientId) {
    throw new HttpError(503, 'GOOGLE_NOT_CONFIGURED', '尚未設定 Google 登入');
  }
  if (typeof credential !== 'string' || !credential || credential.length > 4096) {
    throw new HttpError(400, 'INVALID_GOOGLE_CREDENTIAL', 'Google 驗證失敗，請重試');
  }
  oauthClient ||= new OAuth2Client(runtimeConfig.googleClientId);
  let payload;
  try {
    const ticket = await oauthClient.verifyIdToken({ idToken: credential, audience: runtimeConfig.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new HttpError(401, 'INVALID_GOOGLE_CREDENTIAL', 'Google 驗證失敗，請重試');
  }
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new HttpError(401, 'GOOGLE_EMAIL_UNVERIFIED', '此 Google 帳號的 Email 尚未驗證');
  }
  return { subject: payload.sub, email: normalizeEmail(payload.email) };
}
