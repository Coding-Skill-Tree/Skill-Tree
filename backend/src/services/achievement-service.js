const VALID_SOURCE_TYPES = new Set(['xp_ledger', 'skill_completion']);

function validateMemberId(userId) {
  if (!/^[1-9][0-9]*$/u.test(String(userId))) {
    throw new TypeError('成就服務需要有效的會員 ID。');
  }
}

function validateAwardSource(sourceType, sourceId) {
  if (!VALID_SOURCE_TYPES.has(sourceType)) {
    throw new TypeError('成就授予來源類型無效。');
  }
  if (typeof sourceId !== 'string' || sourceId.length === 0 || sourceId.length > 128) {
    throw new TypeError('成就授予來源 ID 無效。');
  }
}

/** Evaluate and persist newly earned awards inside the caller's transaction. */
export async function grantEligibleAchievements(database, { userId, sourceType, sourceId }) {
  validateMemberId(userId);
  validateAwardSource(sourceType, sourceId);

  const result = await database.query(
    `WITH member_totals AS (
       SELECT
         COALESCE((SELECT sum(amount) FROM xp_ledger WHERE user_id = $1), 0)::numeric AS total_xp,
         (SELECT count(DISTINCT skill_id) FROM user_skill_completions WHERE user_id = $1)::bigint AS completed_skill_count
     ), qualifying AS (
       SELECT achievement.id, achievement.rule_version
       FROM achievements AS achievement
       CROSS JOIN member_totals AS totals
       WHERE (achievement.criterion_type = 'total_xp' AND totals.total_xp >= achievement.threshold)
          OR (achievement.criterion_type = 'completed_skills' AND totals.completed_skill_count >= achievement.threshold)
     )
     INSERT INTO member_achievements
       (user_id, achievement_id, source_type, source_id, rule_version)
     SELECT $1, qualifying.id, $2, $3, qualifying.rule_version
     FROM qualifying
     ON CONFLICT (user_id, achievement_id) DO NOTHING
     RETURNING achievement_id AS "achievementId", earned_at AS "earnedAt"`,
    [userId, sourceType, sourceId],
  );

  return result.rows;
}

export async function listMemberAchievements(database, userId) {
  validateMemberId(userId);
  const result = await database.query(
    `SELECT achievement.id, achievement.name, achievement.description,
            achievement.criterion_type AS "criterionType",
            achievement.threshold::integer AS "threshold",
            CASE WHEN member_award.user_id IS NULL THEN 'locked' ELSE 'earned' END AS status,
            member_award.earned_at AS "earnedAt"
     FROM achievements AS achievement
     LEFT JOIN member_achievements AS member_award
       ON member_award.achievement_id = achievement.id AND member_award.user_id = $1
     ORDER BY achievement.display_order, achievement.id`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    criterion: { type: row.criterionType, threshold: row.threshold },
    status: row.status,
    earnedAt: row.earnedAt?.toISOString() ?? null,
  }));
}
