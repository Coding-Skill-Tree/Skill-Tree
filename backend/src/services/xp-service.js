/** Read the authoritative posted XP balance for one authenticated member. */
export async function getMemberXpTotal(database, userId) {
  const result = await database.query(
    'SELECT COALESCE(SUM(amount), 0)::text AS "totalXp" FROM xp_ledger WHERE user_id = $1',
    [userId],
  );
  return result.rows[0]?.totalXp ?? '0';
}
