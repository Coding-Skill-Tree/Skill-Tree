import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { pool } from '../db/pool.js';
import { requireAdmin, requireMemberManager } from '../middleware/require-admin.js';
import { HttpError, validationError } from '../lib/http-error.js';
import { sendSuccess } from '../lib/api-response.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { isValidEmail, normalizeEmail, validateAdminPassword, validateLogin } from '../lib/validation.js';
import { assertLoginNotBlocked, clearLoginFailures, hashRateLimitSubject, recordLoginFailure } from '../services/auth-rate-limit.js';
import { createAdminSession, revokeAdminSession } from '../services/session-service.js';
import { sendAdminInviteEmail } from '../services/email-service.js';

export const adminRouter = Router();

let dummyPasswordHashPromise;
function dummyPasswordHash() {
  dummyPasswordHashPromise ||= hashPassword(randomBytes(32).toString('hex'));
  return dummyPasswordHashPromise;
}

adminRouter.post('/auth/login', async (request, response, next) => {
  const username = typeof request.body?.username === 'string' ? request.body.username.trim().toLowerCase() : '';
  const password = request.body?.password;
  try {
    validateLogin(username, password, true);
    const subjectHash = hashRateLimitSubject('admin_login', username);
    await assertLoginNotBlocked('admin_login', subjectHash);
    const result = await pool.query(
      'SELECT id, username, role, password_hash AS "passwordHash", disabled_at AS "disabledAt" FROM admin_accounts WHERE username = $1',
      [username],
    );
    const admin = result.rows[0];
    const passwordMatches = await verifyPassword(password, admin?.passwordHash || await dummyPasswordHash());
    if (!admin || admin.disabledAt || !passwordMatches) {
      await recordLoginFailure('admin_login', subjectHash);
      throw new HttpError(401, 'INVALID_CREDENTIALS', '管理員帳號或密碼錯誤');
    }

    await clearLoginFailures('admin_login', subjectHash);
    await createAdminSession(admin.id, response);
    sendSuccess(response, { adminId: String(admin.id), username: admin.username, role: admin.role });
  } catch (error) {
    next(error);
  }
});

adminRouter.get('/me', requireAdmin, (request, response) => {
  sendSuccess(response, { adminId: String(request.admin.id), username: request.admin.username, role: request.admin.role });
});

adminRouter.post('/auth/logout', async (request, response, next) => {
  try {
    await revokeAdminSession(request, response);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

function readInviteToken(value) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/u.test(value)) {
    throw new HttpError(404, 'ADMIN_INVITE_NOT_FOUND', '邀請連結無效或已失效');
  }
  return value;
}

function adminInviteUrl(token) {
  const baseUrl = process.env.PUBLIC_APP_URL || 'http://localhost:5173';
  const url = new URL('/admin/invite', baseUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

adminRouter.get('/team/invites/accept', async (request, response, next) => {
  try {
    const tokenHash = createHash('sha256').update(readInviteToken(request.query.token)).digest('hex');
    const result = await pool.query(
      `SELECT email_normalized AS email, role, expires_at AS "expiresAt"
       FROM admin_invites
       WHERE token_hash = $1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()`,
      [tokenHash],
    );
    const invite = result.rows[0];
    if (!invite) throw new HttpError(410, 'ADMIN_INVITE_EXPIRED', '邀請連結已到期或已使用，請管理員重新邀請');
    sendSuccess(response, { ...invite, expiresAt: new Date(invite.expiresAt).toISOString() });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/team/invites/accept', async (request, response, next) => {
  let tokenHash;
  let username;
  let passwordHash;
  try {
    tokenHash = createHash('sha256').update(readInviteToken(request.body?.token)).digest('hex');
    username = typeof request.body?.username === 'string' ? request.body.username.trim().toLowerCase() : '';
    validateLogin(username, request.body?.password, true);
    validateAdminPassword(request.body?.password);
    passwordHash = await hashPassword(request.body.password);
  } catch (error) {
    return next(error);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const inviteResult = await client.query(
      `SELECT id, email_normalized AS email, role
       FROM admin_invites
       WHERE token_hash = $1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
       FOR UPDATE`,
      [tokenHash],
    );
    const invite = inviteResult.rows[0];
    if (!invite) throw new HttpError(410, 'ADMIN_INVITE_EXPIRED', '邀請連結已到期或已使用，請管理員重新邀請');

    const inserted = await client.query(
      `INSERT INTO admin_accounts(username, email_normalized, password_hash, role)
       VALUES ($1, $2, $3, $4) RETURNING id::text AS id, username, role`,
      [username, invite.email, passwordHash, invite.role],
    );
    const account = inserted.rows[0];
    await client.query(
      `UPDATE admin_invites SET accepted_at = now(), accepted_admin_id = $1 WHERE id = $2`,
      [account.id, invite.id],
    );
    await client.query(
      `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
       VALUES ($1, 'admin.invite.accept', 'admin_account', $2, $3::jsonb)`,
      [account.id, account.id, JSON.stringify({ email: invite.email, role: invite.role })],
    );
    await client.query('COMMIT');
    sendSuccess(response, { adminId: account.id, username: account.username, role: account.role }, 201);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') {
      return next(new HttpError(409, 'ADMIN_INVITE_CONFLICT', '帳號名稱或 Email 已被其他管理員使用'));
    }
    next(error);
  } finally {
    client.release();
  }
});

adminRouter.use(requireAdmin);

const MEMBERS_PAGE_SIZE = 20;
const MAX_BIGINT = 9223372036854775807n;

adminRouter.get('/team/invites', requireMemberManager, async (request, response, next) => {
  try {
    const result = await pool.query(
      `SELECT id::text AS id, email_normalized AS email, role,
              created_at AS "createdAt", expires_at AS "expiresAt"
       FROM admin_invites
       WHERE accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
         AND ($1 = 'owner' OR created_by = $2)
       ORDER BY created_at DESC`,
      [request.admin.role, request.admin.id],
    );
    sendSuccess(response, result.rows.map((invite) => ({
      ...invite,
      createdAt: new Date(invite.createdAt).toISOString(),
      expiresAt: new Date(invite.expiresAt).toISOString(),
    })));
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/team/invites', requireMemberManager, async (request, response, next) => {
  const email = normalizeEmail(request.body?.email);
  const role = request.body?.role;
  const fields = {};
  if (!isValidEmail(email)) fields.email = '請輸入有效的 Email';
  if (!['admin', 'writer'].includes(role)) fields.role = '角色只能選擇管理員或作家';
  if (Object.keys(fields).length) return next(validationError(fields));

  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const client = await pool.connect();
  let invite;
  try {
    await client.query('BEGIN');
    const existingAccount = await client.query(
      'SELECT id FROM admin_accounts WHERE email_normalized = $1',
      [email],
    );
    if (existingAccount.rowCount) {
      throw new HttpError(409, 'ADMIN_EMAIL_ALREADY_USED', '此 Email 已連結到管理員帳號');
    }
    await client.query(
      `UPDATE admin_invites SET revoked_at = now()
       WHERE email_normalized = $1 AND accepted_at IS NULL AND revoked_at IS NULL`,
      [email],
    );
    const inserted = await client.query(
      `INSERT INTO admin_invites(email_normalized, role, token_hash, created_by, expires_at)
       VALUES ($1, $2, $3, $4, now() + interval '72 hours')
       RETURNING id::text AS id, email_normalized AS email, role, expires_at AS "expiresAt"`,
      [email, role, tokenHash, request.admin.id],
    );
    invite = inserted.rows[0];
    await client.query(
      `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
       VALUES ($1, 'admin.invite.create', 'admin_invite', $2, $3::jsonb)`,
      [request.admin.id, invite.id, JSON.stringify({ email, role })],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
    return;
  } finally {
    client.release();
  }

  const inviteUrl = adminInviteUrl(token);
  let emailSent = true;
  try {
    await sendAdminInviteEmail({ to: email, inviteUrl, role });
  } catch (error) {
    emailSent = false;
    console.error('Admin invitation email delivery failed:', error.message);
  }
  sendSuccess(response, {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    expiresAt: new Date(invite.expiresAt).toISOString(),
    inviteUrl,
    emailSent,
  }, 201);
});

adminRouter.post('/team/invites/:id/revoke', requireMemberManager, async (request, response, next) => {
  const inviteId = request.params.id;
  if (!/^[1-9][0-9]*$/u.test(inviteId) || BigInt(inviteId) > MAX_BIGINT) {
    return next(new HttpError(404, 'ADMIN_INVITE_NOT_FOUND', '找不到這位邀請'));
  }
  try {
    const result = await pool.query(
      `UPDATE admin_invites SET revoked_at = now()
       WHERE id = $1 AND accepted_at IS NULL AND revoked_at IS NULL
         AND ($2 = 'owner' OR created_by = $3)
       RETURNING id::text AS id, email_normalized AS email, role`,
      [inviteId, request.admin.role, request.admin.id],
    );
    if (!result.rows[0]) throw new HttpError(404, 'ADMIN_INVITE_NOT_FOUND', '找不到有效的邀請');
    await pool.query(
      `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
       VALUES ($1, 'admin.invite.revoke', 'admin_invite', $2, $3::jsonb)`,
      [request.admin.id, inviteId, JSON.stringify({ email: result.rows[0].email, role: result.rows[0].role })],
    );
    sendSuccess(response, { revoked: true, id: inviteId });
  } catch (error) {
    next(error);
  }
});

function parseTeamAccountId(value) {
  if (typeof value !== 'string' || !/^[1-9][0-9]*$/u.test(value)) {
    throw new HttpError(404, 'TEAM_ACCOUNT_NOT_FOUND', '找不到這位組員');
  }
  try {
    if (BigInt(value) > MAX_BIGINT) throw new HttpError(404, 'TEAM_ACCOUNT_NOT_FOUND', '找不到這位組員');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(404, 'TEAM_ACCOUNT_NOT_FOUND', '找不到這位組員');
  }
  return value;
}

function parseTeamAccountChanges(body) {
  const fields = {};
  const changes = {};
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw validationError({ body: '請提供組員權限或停用狀態' });
  }
  for (const key of Object.keys(body)) {
    if (!['role', 'disabled'].includes(key)) fields[key] = '不支援此欄位';
  }
  if (Object.hasOwn(body, 'role')) {
    if (!['admin', 'writer'].includes(body.role)) fields.role = '組員角色只能設定為管理員或作家';
    else changes.role = body.role;
  }
  if (Object.hasOwn(body, 'disabled')) {
    if (typeof body.disabled !== 'boolean') fields.disabled = '停用狀態必須是布林值';
    else changes.disabled = body.disabled;
  }
  if (Object.keys(body).length === 0) fields.body = '至少要提供一項變更';
  if (Object.keys(fields).length) throw validationError(fields);
  return changes;
}

adminRouter.get('/team', requireMemberManager, async (_request, response, next) => {
  try {
    const result = await pool.query(
      `SELECT id::text AS id, username, email_normalized AS email, role,
              disabled_at AS "disabledAt", created_at AS "createdAt"
       FROM admin_accounts ORDER BY created_at, id`,
    );
    sendSuccess(response, result.rows.map((account) => ({
      ...account,
      createdAt: new Date(account.createdAt).toISOString(),
      disabledAt: account.disabledAt ? new Date(account.disabledAt).toISOString() : null,
    })));
  } catch (error) {
    next(error);
  }
});

adminRouter.patch('/team/:id', requireMemberManager, async (request, response, next) => {
  const accountId = parseTeamAccountId(request.params.id);
  let changes;
  try {
    changes = parseTeamAccountChanges(request.body);
  } catch (error) {
    return next(error);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const currentResult = await client.query(
      'SELECT id::text AS id, username, role, disabled_at AS "disabledAt" FROM admin_accounts WHERE id = $1 FOR UPDATE',
      [accountId],
    );
    const current = currentResult.rows[0];
    if (!current) throw new HttpError(404, 'TEAM_ACCOUNT_NOT_FOUND', '找不到這位組員');
    if (current.id === String(request.admin.id)) {
      throw validationError({ account: '目前登入的管理員不能透過此操作修改或停用自己的帳號' });
    }
    if (current.role === 'owner') {
      throw validationError({ account: '最高權限管理員帳號不能修改' });
    }
    if (request.admin.role === 'admin' && current.role !== 'writer') {
      throw new HttpError(403, 'ADMIN_TEAM_WRITER_ONLY', '一般管理員只能修改作家帳號');
    }

    const nextDisabled = changes.disabled ?? Boolean(current.disabledAt);
    const updated = changes.role
      ? await client.query(
        `UPDATE admin_accounts
         SET role = $1,
             disabled_at = CASE WHEN $2 THEN COALESCE(disabled_at, now()) ELSE NULL END,
             updated_at = now()
         WHERE id = $3
         RETURNING id::text AS id, username, role, disabled_at AS "disabledAt", created_at AS "createdAt"`,
        [changes.role, nextDisabled, accountId],
      )
      : await client.query(
        `UPDATE admin_accounts
         SET disabled_at = CASE WHEN $1 THEN COALESCE(disabled_at, now()) ELSE NULL END,
             updated_at = now()
         WHERE id = $2
         RETURNING id::text AS id, username, role, disabled_at AS "disabledAt", created_at AS "createdAt"`,
        [nextDisabled, accountId],
      );

    if (changes.disabled === true) {
      await client.query('DELETE FROM admin_sessions WHERE admin_id = $1', [accountId]);
    }
    if (changes.role && changes.role !== current.role) {
      await client.query(
        `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
         VALUES ($1, 'admin.role.change', 'admin_account', $2, $3::jsonb)`,
        [request.admin.id, accountId, JSON.stringify({ from: current.role, to: changes.role })],
      );
    }
    if (Object.hasOwn(changes, 'disabled') && nextDisabled !== Boolean(current.disabledAt)) {
      await client.query(
        `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
         VALUES ($1, $2, 'admin_account', $3, $4::jsonb)`,
        [request.admin.id, nextDisabled ? 'admin.disable' : 'admin.enable', accountId, JSON.stringify({ role: changes.role ?? current.role, disabled: nextDisabled })],
      );
    }
    await client.query('COMMIT');
    const account = updated.rows[0];
    sendSuccess(response, {
      ...account,
      createdAt: new Date(account.createdAt).toISOString(),
      disabledAt: account.disabledAt ? new Date(account.disabledAt).toISOString() : null,
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});

adminRouter.delete('/team/:id', requireMemberManager, async (request, response, next) => {
  const accountId = parseTeamAccountId(request.params.id);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const currentResult = await client.query(
      `SELECT id::text AS id, username, role
       FROM admin_accounts WHERE id = $1 FOR UPDATE`,
      [accountId],
    );
    const current = currentResult.rows[0];
    if (!current) throw new HttpError(404, 'TEAM_ACCOUNT_NOT_FOUND', '找不到這位組員');
    if (current.id === String(request.admin.id)) {
      throw validationError({ account: '目前登入的管理員不能刪除自己的帳號' });
    }
    if (current.role === 'owner') {
      throw validationError({ account: '最高權限管理員帳號不能刪除' });
    }
    if (request.admin.role === 'admin' && current.role !== 'writer') {
      throw new HttpError(403, 'ADMIN_TEAM_WRITER_ONLY', '一般管理員只能刪除作家帳號');
    }

    const revokedInvites = await client.query(
      `UPDATE admin_invites SET revoked_at = now()
       WHERE created_by = $1 AND accepted_at IS NULL AND revoked_at IS NULL
       RETURNING id`,
      [accountId],
    );
    await client.query(
      `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
       VALUES ($1, 'admin.delete', 'admin_account', $2, $3::jsonb)`,
      [request.admin.id, accountId, JSON.stringify({
        username: current.username,
        role: current.role,
        revokedInvites: revokedInvites.rowCount,
      })],
    );
    await client.query('DELETE FROM admin_accounts WHERE id = $1', [accountId]);
    await client.query('COMMIT');
    sendSuccess(response, {
      deleted: true,
      id: current.id,
      username: current.username,
      role: current.role,
      revokedInvites: revokedInvites.rowCount,
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});

function memberNotFound() {
  return new HttpError(404, 'MEMBER_NOT_FOUND', '找不到這位會員');
}

function parseMemberId(value) {
  if (typeof value !== 'string' || !/^[1-9][0-9]*$/u.test(value)) throw memberNotFound();
  try {
    if (BigInt(value) > MAX_BIGINT) throw memberNotFound();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw memberNotFound();
  }
  return value;
}

function parseMembersQuery(query) {
  if (query.keyword !== undefined && typeof query.keyword !== 'string') {
    throw validationError({ keyword: '關鍵字格式錯誤' });
  }
  const rawKeyword = typeof query.keyword === 'string' ? query.keyword.trim() : '';
  if (Array.from(rawKeyword).length > 100) {
    throw validationError({ keyword: '關鍵字最多 100 個字' });
  }

  const rawPage = query.page === undefined ? '1' : String(query.page);
  if (!/^\d+$/u.test(rawPage) || !Number.isSafeInteger(Number(rawPage)) || Number(rawPage) < 1) {
    throw validationError({ page: '頁碼必須是正整數' });
  }
  return { keyword: rawKeyword, page: Number(rawPage) };
}

async function readMemberDetails(database, memberId) {
  const result = await database.query(
    `SELECT u.id::text AS id, p.nickname, p.avatar_id AS "avatarId",
            COALESCE(p.role, 'member') AS role, COALESCE(p.level, 1)::int AS level,
            u.email_normalized AS email,
            u.created_at AS "createdAt", p.route AS "learningRoute",
            COALESCE(p.onboarding_completed, false) AS "onboardingCompleted",
            EXISTS (
              SELECT 1 FROM member_auth_identities identity
              WHERE identity.user_id = u.id AND identity.provider = 'google'
            ) AS "googleLinked",
            (u.suspended_at IS NOT NULL) AS suspended,
            u.suspended_at AS "suspendedAt"
     FROM users u
     LEFT JOIN member_profiles p ON p.user_id = u.id
     WHERE u.id = $1 AND u.deleted_at IS NULL`,
    [memberId],
  );
  const member = result.rows[0];
  if (!member) throw memberNotFound();
  const xpResult = await database.query(
    'SELECT COALESCE(SUM(amount), 0)::text AS xp FROM xp_ledger WHERE user_id = $1',
    [member.id],
  );
  const progressResult = await database.query(
    `SELECT c.name AS "courseName", COUNT(DISTINCT s.id)::int AS "totalLevels",
            COUNT(DISTINCT completion.skill_id)::int AS "currentLevel"
     FROM skill_categories c
     JOIN skills s ON s.category_id = c.id AND s.active = true
     LEFT JOIN user_skill_completions completion
       ON completion.skill_id = s.id AND completion.user_id = $1
     WHERE c.active = true
     GROUP BY c.id, c.name, c.sort_order
     ORDER BY c.sort_order, c.name`,
    [member.id],
  );
  const xp = xpResult.rows[0]?.xp ?? '0';
  return {
    userId: member.id,
    role: member.role,
    username: member.nickname,
    avatarId: member.avatarId,
    email: member.email,
    createdAt: new Date(member.createdAt).toISOString(),
    learningRoute: member.learningRoute,
    onboardingCompleted: member.onboardingCompleted,
    googleLinked: member.googleLinked,
    suspended: member.suspended,
    suspendedAt: member.suspendedAt ? new Date(member.suspendedAt).toISOString() : null,
    xp,
    level: member.level,
    courseProgress: progressResult.rows,
  };
}

adminRouter.get('/members', requireMemberManager, async (request, response, next) => {
  const client = await pool.connect();
  try {
    const { keyword, page: requestedPage } = parseMembersQuery(request.query);
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const countResult = await client.query(
      `SELECT count(*)::int AS total
       FROM users u LEFT JOIN member_profiles p ON p.user_id = u.id
       WHERE u.deleted_at IS NULL AND (
         $1 = ''
         OR strpos(lower(COALESCE(p.nickname, '')), lower($1)) > 0
         OR strpos(lower(u.email_normalized), lower($1)) > 0
       )`,
      [keyword],
    );
    const total = countResult.rows[0].total;
    const totalPages = Math.max(1, Math.ceil(total / MEMBERS_PAGE_SIZE));
    const page = Math.min(requestedPage, totalPages);
    const offset = (BigInt(page) - 1n) * BigInt(MEMBERS_PAGE_SIZE);
    const memberResult = await client.query(
      `SELECT u.id::text AS id, p.nickname, p.avatar_id AS "avatarId", u.email_normalized AS email,
              u.created_at AS "createdAt", (u.suspended_at IS NOT NULL) AS suspended
       FROM users u LEFT JOIN member_profiles p ON p.user_id = u.id
       WHERE u.deleted_at IS NULL AND (
         $1 = ''
         OR strpos(lower(COALESCE(p.nickname, '')), lower($1)) > 0
         OR strpos(lower(u.email_normalized), lower($1)) > 0
       )
       ORDER BY u.created_at DESC, u.id DESC
       LIMIT $2 OFFSET $3`,
      [keyword, MEMBERS_PAGE_SIZE, offset.toString()],
    );
    await client.query('COMMIT');
    sendSuccess(response, {
      items: memberResult.rows.map((member) => ({
        userId: member.id,
        username: member.nickname,
        avatarId: member.avatarId,
        email: member.email,
        createdAt: new Date(member.createdAt).toISOString(),
        suspended: member.suspended,
      })),
      page,
      pageSize: MEMBERS_PAGE_SIZE,
      total,
      totalPages,
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});

adminRouter.get('/members/:id', requireMemberManager, async (request, response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const member = await readMemberDetails(client, parseMemberId(request.params.id));
    await client.query('COMMIT');
    sendSuccess(response, member);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});

async function setMemberSuspension(request, response, next, suspend) {
  const memberId = parseMemberId(request.params.id);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const current = await client.query('SELECT suspended_at AS "suspendedAt" FROM users WHERE id = $1 AND deleted_at IS NULL FOR UPDATE', [memberId]);
    if (!current.rows[0]) throw memberNotFound();

    const currentlySuspended = Boolean(current.rows[0].suspendedAt);
    if (suspend && !currentlySuspended) {
      await client.query('UPDATE users SET suspended_at = now(), updated_at = now() WHERE id = $1', [memberId]);
      await client.query('DELETE FROM member_sessions WHERE user_id = $1', [memberId]);
      await client.query(
        `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id)
         VALUES ($1, 'member.suspend', 'member', $2)`,
        [request.admin.id, memberId],
      );
    } else if (!suspend && currentlySuspended) {
      await client.query('UPDATE users SET suspended_at = NULL, updated_at = now() WHERE id = $1', [memberId]);
      await client.query(
        `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id)
         VALUES ($1, 'member.restore', 'member', $2)`,
        [request.admin.id, memberId],
      );
    }

    const member = await readMemberDetails(client, memberId);
    await client.query('COMMIT');
    sendSuccess(response, member);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
}

adminRouter.post('/members/:id/suspend', requireMemberManager, (request, response, next) => setMemberSuspension(request, response, next, true));
adminRouter.post('/members/:id/restore', requireMemberManager, (request, response, next) => setMemberSuspension(request, response, next, false));

adminRouter.delete('/members/:id', requireMemberManager, async (request, response, next) => {
  let memberId;
  try {
    memberId = parseMemberId(request.params.id);
  } catch (error) {
    return next(error);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const current = await client.query(
      'SELECT id, email_normalized FROM users WHERE id = $1 AND deleted_at IS NULL FOR UPDATE',
      [memberId],
    );
    const member = current.rows[0];
    if (!member) throw memberNotFound();

    const loginHash = hashRateLimitSubject('member_login', member.email_normalized);
    const resetHash = hashRateLimitSubject('password_reset', member.email_normalized);
    const verifyHash = hashRateLimitSubject('email_verify', member.email_normalized);
    const anonymizedEmail = `deleted-${member.id}-${randomBytes(16).toString('hex')}@deleted.invalid`;
    await client.query(
      `UPDATE users
       SET email_normalized = $1,
           password_hash = NULL,
           email_verified_at = NULL,
           suspended_at = COALESCE(suspended_at, now()),
           deleted_at = now(),
           created_at = now(),
           updated_at = now()
       WHERE id = $2`,
      [anonymizedEmail, member.id],
    );
    const deletedSessions = await client.query('DELETE FROM member_sessions WHERE user_id = $1', [member.id]);
    const deletedTokens = await client.query('DELETE FROM email_tokens WHERE user_id = $1', [member.id]);
    const deletedIdentities = await client.query('DELETE FROM member_auth_identities WHERE user_id = $1', [member.id]);
    const deletedNotifications = await client.query('DELETE FROM member_notifications WHERE user_id = $1', [member.id]);
    await client.query(
      `DELETE FROM auth_rate_limits
       WHERE (scope = 'member_login' AND subject_hash = $1)
          OR (scope = 'password_reset' AND subject_hash = $2)
          OR (scope = 'email_verify' AND subject_hash = $3)`,
      [loginHash, resetHash, verifyHash],
    );
    await client.query(
      `UPDATE member_profiles
       SET nickname = NULL, avatar_id = NULL, route = NULL,
           onboarding_completed = false, updated_at = now()
       WHERE user_id = $1`,
      [member.id],
    );
    await client.query(
      `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
       VALUES ($1, 'member.anonymize', 'member', $2, $3::jsonb)`,
      [request.admin.id, member.id, JSON.stringify({
        sessionsRemoved: deletedSessions.rowCount,
        tokensRemoved: deletedTokens.rowCount,
        identitiesRemoved: deletedIdentities.rowCount,
        notificationsRemoved: deletedNotifications.rowCount,
        learningHistoryRetained: true,
      })],
    );
    await client.query('COMMIT');
    response.status(204).end();
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});
