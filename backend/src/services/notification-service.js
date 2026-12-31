import { randomUUID } from "node:crypto";

async function countUnreadNotifications(database, userId) {
  const result = await database.query(
    `SELECT count(*)::int AS count
     FROM member_notifications
     WHERE user_id = $1 AND cleared_at IS NULL AND read_at IS NULL`,
    [userId],
  );
  return result.rows[0].count;
}

export async function createNotification(
  database,
  { userId, type, eventKey, title, message },
) {
  const result = await database.query(
    `INSERT INTO member_notifications (id, user_id, type, event_key, title, message)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, type, event_key) DO NOTHING
     RETURNING id, user_id AS "userId", type, event_key AS "eventKey", title, message,
               created_at AS "createdAt", read_at AS "readAt", cleared_at AS "clearedAt"`,
    [randomUUID(), userId, type, eventKey, title, message],
  );
  return result.rows[0] ?? null;
}

export async function listMemberNotifications(database, userId) {
  const result = await database.query(
    `SELECT id, type, title, message, created_at AS "createdAt", read_at AS "readAt"
     FROM member_notifications
     WHERE user_id = $1 AND cleared_at IS NULL
     ORDER BY created_at DESC, id DESC`,
    [userId],
  );
  return {
    items: result.rows,
    unreadCount: result.rows.filter((record) => record.readAt === null).length,
  };
}

export async function markNotificationRead(
  database,
  { userId, notificationId },
) {
  const result = await database.query(
    `UPDATE member_notifications
     SET read_at = COALESCE(read_at, now())
     WHERE id = $1 AND user_id = $2 AND cleared_at IS NULL
     RETURNING id, read_at AS "readAt"`,
    [notificationId, userId],
  );
  if (!result.rows[0]) return null;
  return {
    ...result.rows[0],
    unreadCount: await countUnreadNotifications(database, userId),
  };
}

export async function clearMemberNotifications(database, userId) {
  const result = await database.query(
    `UPDATE member_notifications
     SET cleared_at = now()
     WHERE user_id = $1 AND cleared_at IS NULL`,
    [userId],
  );
  return {
    clearedCount: result.rowCount,
    unreadCount: await countUnreadNotifications(database, userId),
  };
}
