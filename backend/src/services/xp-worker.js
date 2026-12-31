import { grantEligibleAchievements } from './achievement-service.js';
import { XP_BY_NODE_TYPE } from '../lib/xp-rewards.js';
import { getMemberLevel } from '../lib/member-level.js';
import { createNotification } from './notification-service.js';

const EVENT_TYPE = 'skill.first_pass';
const SOURCE_TYPE = 'quiz_attempt';
export const XP_WORKER_CONFIG = Object.freeze({
  maxAttempts: 5,
  leaseSeconds: 60,
  batchLimit: 1,
  retryDelaySeconds: Object.freeze([30, 60, 120, 300]),
});
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

class XpEventError extends Error {
  constructor(code, message, { permanent = false } = {}) {
    super(message);
    this.name = 'XpEventError';
    this.code = code;
    this.permanent = permanent;
  }
}

async function inTransaction(pool, operation, beginStatement = 'BEGIN', immediate = false) {
  const client = await pool.connect();
  try {
    await client.query(beginStatement);
    if (immediate) await client.query("SET LOCAL statement_timeout = '1s'");
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // 保留原始資料庫錯誤；連線釋放時交由 pg pool 處理失敗交易。
    }
    throw error;
  } finally {
    client.release();
  }
}

// Claim and exhausted-lease recovery share one statement and update disjoint rows.
export async function claimXpOutboxEvents(pool, eventId = null, recoverExpired = true) {
  async function claim(database) {
    const result = await database.query(
      `WITH expired AS (
         UPDATE xp_outbox
         SET status = 'failed', terminal_at = now(), last_failed_at = now(),
             last_error_code = 'MAX_ATTEMPTS_LEASE_EXPIRED',
             last_error = 'Lease expired on the final allowed attempt',
             lease_token = NULL, lease_expires_at = NULL
         WHERE $5::boolean AND status = 'processing' AND attempts >= $1
           AND ($4::uuid IS NULL OR event_id = $4)
           AND (lease_expires_at IS NULL OR lease_expires_at <= now())
       ), candidates AS (
         SELECT event_id
         FROM xp_outbox
         WHERE (
           (status IN ('pending', 'failed') AND terminal_at IS NULL AND available_at <= now())
           OR (status = 'processing' AND (lease_expires_at IS NULL OR lease_expires_at <= now()))
         )
           AND attempts < $1
           AND ($4::uuid IS NULL OR event_id = $4)
         ORDER BY available_at, created_at, event_id
         LIMIT $2
         FOR UPDATE SKIP LOCKED
       )
       UPDATE xp_outbox AS event
       SET status = 'processing',
           attempts = event.attempts + 1,
           lease_token = gen_random_uuid(),
           lease_expires_at = now() + ($3::integer * interval '1 second'),
           terminal_at = NULL
       FROM candidates
       WHERE event.event_id = candidates.event_id
       RETURNING event.event_id::text AS "eventId",
                 event.user_id::text AS "userId",
                 event.source_type AS "sourceType",
                 event.source_id AS "sourceId",
                 event.event_type AS "eventType",
                 event.payload,
                 event.attempts,
                 event.lease_token::text AS "leaseToken",
                 event.lease_expires_at AS "leaseExpiresAt"`,
      [XP_WORKER_CONFIG.maxAttempts, XP_WORKER_CONFIG.batchLimit, XP_WORKER_CONFIG.leaseSeconds, eventId, recoverExpired],
    );
    return result.rows;
  }

  if (eventId !== null) return inTransaction(pool, claim, 'BEGIN', true);
  return claim(pool);
}

function validateEnvelope(event) {
  if (!event || typeof event !== 'object'
    || !UUID_PATTERN.test(event.eventId ?? '')
    || !/^[1-9][0-9]*$/u.test(event.userId ?? '')
    || !UUID_PATTERN.test(event.leaseToken ?? '')
    || event.sourceType !== SOURCE_TYPE
    || !UUID_PATTERN.test(event.sourceId ?? '')
    || event.eventType !== EVENT_TYPE
    || !event.payload || typeof event.payload !== 'object'
    || Array.isArray(event.payload)
    || typeof event.payload.skillId !== 'string'
    || !event.payload.skillId
    || event.payload.skillId.length > 80
    || event.payload.attemptId !== event.sourceId
    || !Number.isSafeInteger(event.payload.catalogVersion)
    || event.payload.catalogVersion < 1
    || typeof event.payload.completedAt !== 'string'
    || !Number.isFinite(Date.parse(event.payload.completedAt))) {
    throw new XpEventError('INVALID_EVENT', 'XP Outbox event is invalid', { permanent: true });
  }
}

// 鎖住事件並重新驗證 lease，再依資料庫 node_type 計算金額；Ledger 與 completed 同交易提交。
export async function processXpOutboxEvent(pool, event, { immediate = false } = {}) {
  validateEnvelope(event);
  return inTransaction(pool, async (client) => {
    // 負數 advisory key 保留給同會員的 XP 入帳，與 migration 的正數鎖區隔。
    // 先取鎖再執行查詢，讓 READ COMMITTED 看見前一筆入帳交易的提交。
    await client.query('SELECT pg_advisory_xact_lock(-($1::bigint))', [event.userId]);

    const locked = await client.query(
      `SELECT event.event_id::text AS "eventId",
              event.user_id::text AS "userId",
              event.status,
              event.source_type AS "sourceType",
              event.source_id AS "sourceId",
              event.event_type AS "eventType",
              event.lease_token::text AS "leaseToken",
              event.lease_expires_at > clock_timestamp() AS "leaseActive",
              event.payload,
              snapshot.node_type AS "nodeType"
       FROM xp_outbox AS event
       LEFT JOIN skill_catalog_node_types AS snapshot
         ON snapshot.catalog_version = $2
        AND snapshot.skill_id = event.payload->>'skillId'
       WHERE event.event_id = $1
       FOR UPDATE OF event`,
      [event.eventId, event.payload.catalogVersion],
    );
    const current = locked.rows[0];
    if (!current) return { status: 'missing' };
    if (current.status === 'completed') return { status: 'already_completed' };
    if (current.status !== 'processing'
      || current.leaseToken !== event.leaseToken
      || !current.leaseActive) {
      return { status: 'lease_lost' };
    }
    if (current.userId !== event.userId
      || current.sourceType !== event.sourceType
      || current.sourceId !== event.sourceId
      || current.eventType !== event.eventType
      || current.payload?.skillId !== event.payload.skillId
      || current.payload?.attemptId !== event.sourceId) {
      throw new XpEventError('EVENT_ENVELOPE_MISMATCH', 'Claimed event does not match its persisted envelope', { permanent: true });
    }

    const amount = XP_BY_NODE_TYPE[current.nodeType];
    if (!current.nodeType) {
      throw new XpEventError('CATALOG_SNAPSHOT_NOT_FOUND', 'Catalog version has no classification for this skill', { permanent: true });
    }
    if (!amount) {
      throw new XpEventError('UNSUPPORTED_NODE_TYPE', 'Catalog snapshot contains an unsupported node type', { permanent: true });
    }

    await client.query(
      `INSERT INTO member_profiles(user_id, level, updated_at)
       VALUES ($1, 1, now())
       ON CONFLICT (user_id) DO NOTHING`,
      [event.userId],
    );
    const profile = await client.query(
      'SELECT level FROM member_profiles WHERE user_id = $1 FOR UPDATE',
      [event.userId],
    );
    const previousLevel = profile.rows[0].level;

    const ledger = await client.query(
      `INSERT INTO xp_ledger(event_id, user_id, amount, reason)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (event_id) DO NOTHING
       RETURNING event_id`,
      [event.eventId, event.userId, amount, EVENT_TYPE],
    );
    if (!ledger.rowCount) {
      const existing = await client.query(
        `SELECT user_id::text AS "userId", amount, reason
         FROM xp_ledger WHERE event_id = $1`,
        [event.eventId],
      );
      const row = existing.rows[0];
      if (!row || row.userId !== event.userId || row.amount !== amount || row.reason !== EVENT_TYPE) {
        throw new XpEventError('LEDGER_EVENT_CONFLICT', 'Existing ledger entry conflicts with the claimed event', { permanent: true });
      }
    }

    const balance = await client.query(
      'SELECT COALESCE(SUM(amount), 0)::text AS "totalXp" FROM xp_ledger WHERE user_id = $1',
      [event.userId],
    );
    const level = getMemberLevel(balance.rows[0]?.totalXp ?? '0');
    await client.query(
      'UPDATE member_profiles SET level = $2, updated_at = now() WHERE user_id = $1',
      [event.userId, level],
    );
    if (level > previousLevel) {
      await createNotification(client, {
        userId: event.userId,
        type: 'level_up',
        eventKey: event.eventId,
        title: '等級提升',
        message: `恭喜提升至 Lv.${level}（原本 Lv.${previousLevel}）`,
      });
    }

    await grantEligibleAchievements(client, {
      userId: event.userId,
      sourceType: 'xp_ledger',
      sourceId: event.eventId,
    });

    const completed = await client.query(
      `UPDATE xp_outbox
       SET status = 'completed', processed_at = now(), amount = $3,
           lease_token = NULL, lease_expires_at = NULL, last_error = NULL,
           last_error_code = NULL, terminal_at = NULL
       WHERE event_id = $1 AND status = 'processing'
         AND lease_token = $2 AND lease_expires_at > clock_timestamp()`,
      [event.eventId, event.leaseToken, amount],
    );
    if (completed.rowCount !== 1) {
      throw new XpEventError('LEASE_LOST_DURING_PROCESSING', 'Lease expired before event acknowledgement');
    }
    return { status: 'completed', amount };
  }, 'BEGIN ISOLATION LEVEL READ COMMITTED', immediate);
}

function isPermanentFailure(error) {
  if (error?.permanent === true) return true;
  // 資料格式、約束與 SQL 定義錯誤不會靠重試自行修復；連線、序列化等錯誤保留重試機會。
  return typeof error?.code === 'string' && /^(22|23|42)/u.test(error.code);
}

function safeFailureDetails(error) {
  const code = /^[A-Z0-9_]{1,40}$/u.test(String(error?.code ?? ''))
    ? String(error.code)
    : 'XP_EVENT_PROCESSING_ERROR';
  const summary = error instanceof XpEventError
    ? error.message
    : 'Temporary database or worker operation failed';
  return { code, summary };
}

// 失敗回報受 token fence 保護；永久錯誤立即終止，暫時性錯誤使用固定指數退避。
export async function failXpOutboxEvent(pool, event, error) {
  if (!event || typeof event.eventId !== 'string' || typeof event.leaseToken !== 'string') {
    throw new TypeError('XP Outbox failure report 缺少 eventId 或 leaseToken');
  }
  if (!Number.isSafeInteger(event.attempts) || event.attempts < 1) {
    throw new TypeError('failure report 必須帶有有效 claim 次數');
  }
  const terminal = isPermanentFailure(error) || event.attempts >= XP_WORKER_CONFIG.maxAttempts;
  const delaySeconds = terminal ? 0 : XP_WORKER_CONFIG.retryDelaySeconds[event.attempts - 1];
  if (!terminal && delaySeconds === undefined) throw new TypeError('重試次數超出已定義的退避策略');
  const details = safeFailureDetails(error);
  const result = await pool.query(
    `UPDATE xp_outbox
     SET status = CASE WHEN $3 THEN 'failed' ELSE 'pending' END,
         available_at = now() + ($4::integer * interval '1 second'),
         last_failed_at = now(), last_error_code = $5, last_error = $6,
         terminal_at = CASE WHEN $3 THEN now() ELSE NULL END,
         lease_token = NULL, lease_expires_at = NULL
     WHERE event_id = $1 AND status = 'processing'
       AND lease_token = $2 AND lease_expires_at > now()
     RETURNING event_id`,
    [event.eventId, event.leaseToken, terminal, delaySeconds, details.code, details.summary],
  );
  return result.rowCount === 1;
}

// 單筆失敗會記錄狀態並繼續；失敗回報若也失敗，下一輪 claim 會復原過期 Lease。
export async function runXpOutboxBatch(pool, eventId = null, { recoverExpired = true } = {}) {
  const events = await claimXpOutboxEvents(pool, eventId, recoverExpired);
  const results = [];
  for (const event of events) {
    try {
      results.push({ eventId: event.eventId, ...(await processXpOutboxEvent(pool, event, { immediate: eventId !== null })) });
    } catch (error) {
      try {
        const terminal = isPermanentFailure(error) || event.attempts >= XP_WORKER_CONFIG.maxAttempts;
        const recorded = await failXpOutboxEvent(pool, event, error);
        results.push({
          eventId: event.eventId,
          status: recorded ? (terminal ? 'failed' : 'retry_scheduled') : 'lease_lost',
        });
      } catch (reportError) {
        // 單筆失敗回報異常不能讓同一批其他會員事件中斷；保留狀態供執行端告警。
        results.push({ eventId: event.eventId, status: 'failure_report_error', errorCode: reportError?.code ?? 'XP_FAILURE_REPORT_ERROR' });
      }
    }
  }
  return results;
}

export const xpAwardByNodeType = XP_BY_NODE_TYPE;
