/** Read the authoritative posted XP balance for one authenticated member. */
export async function getMemberXpTotal(database, userId) {
  const result = await database.query(
    'SELECT COALESCE(SUM(amount), 0)::text AS "totalXp" FROM xp_ledger WHERE user_id = $1',
    [userId],
  );
  return result.rows[0]?.totalXp ?? '0';
}

/** Read whether one owned quiz attempt earned XP and whether that award posted. */
export async function getQuizAttemptXpStatus(database, { userId, attemptId }) {
  if (!/^[1-9][0-9]*$/u.test(String(userId)) || typeof attemptId !== 'string' || !attemptId) {
    throw new TypeError('Quiz XP status requires a verified member ID and attempt ID.');
  }

  const result = await database.query(
    'SELECT CASE '
      + "WHEN attempt.passed IS NOT TRUE THEN 'not_earned' "
      + "WHEN completion.first_passed_attempt_id IS DISTINCT FROM attempt.id THEN 'not_first_pass' "
      + "WHEN event.status = 'completed' AND ledger.amount IS NOT NULL THEN 'completed' "
      + "WHEN event.status IN ('pending', 'processing') THEN event.status "
      + `ELSE 'failed' END AS "xpStatus", `
      + 'CASE WHEN attempt.passed IS NOT TRUE '
      + 'OR completion.first_passed_attempt_id IS DISTINCT FROM attempt.id THEN 0 '
      + "WHEN event.status = 'completed' AND ledger.amount IS NOT NULL THEN ledger.amount "
      + `ELSE NULL END AS "xpAmount" `
      + 'FROM quiz_attempts AS attempt '
      + 'LEFT JOIN user_skill_completions AS completion '
      + 'ON completion.user_id = attempt.user_id AND completion.skill_id = attempt.skill_id '
      + 'LEFT JOIN xp_outbox AS event ON event.user_id = attempt.user_id '
      + "AND event.source_type = 'quiz_attempt' AND event.source_id = attempt.id::text "
      + "AND event.event_type = 'skill.first_pass' "
      + 'LEFT JOIN xp_ledger AS ledger ON ledger.event_id = event.event_id '
      + 'WHERE attempt.id = $1 AND attempt.user_id = $2',
    [attemptId, userId],
  );
  const row = result.rows[0];
  if (!row || !['not_earned', 'not_first_pass', 'pending', 'processing', 'completed', 'failed'].includes(row.xpStatus)) {
    return { xpStatus: 'failed', xpAmount: null };
  }
  return {
    xpStatus: row.xpStatus,
    xpAmount: Number.isInteger(row.xpAmount) && row.xpAmount >= 0 ? row.xpAmount : null,
  };
}
