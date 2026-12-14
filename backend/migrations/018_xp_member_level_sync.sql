WITH member_xp AS (
  SELECT profile.user_id,
         COALESCE(SUM(ledger.amount), 0)::bigint AS total_xp
  FROM member_profiles AS profile
  LEFT JOIN xp_ledger AS ledger ON ledger.user_id = profile.user_id
  GROUP BY profile.user_id
)
UPDATE member_profiles AS profile
SET level = CASE
      WHEN member_xp.total_xp >= 350 THEN 5
      WHEN member_xp.total_xp >= 220 THEN 4
      WHEN member_xp.total_xp >= 120 THEN 3
      WHEN member_xp.total_xp >= 50 THEN 2
      ELSE 1
    END,
    updated_at = now()
FROM member_xp
WHERE profile.user_id = member_xp.user_id
  AND profile.level IS DISTINCT FROM CASE
    WHEN member_xp.total_xp >= 350 THEN 5
    WHEN member_xp.total_xp >= 220 THEN 4
    WHEN member_xp.total_xp >= 120 THEN 3
    WHEN member_xp.total_xp >= 50 THEN 2
    ELSE 1
  END;
