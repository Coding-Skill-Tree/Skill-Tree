ALTER TABLE achievements ADD COLUMN active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE achievements DROP CONSTRAINT achievements_criterion_type_check;
ALTER TABLE achievements ADD CONSTRAINT achievements_criterion_type_check
  CHECK (criterion_type IN ('total_xp', 'completed_skills', 'final_challenges', 'catalog_completion'));

UPDATE achievements
SET active = false, display_order = display_order + 100
WHERE id IN ('learning-beginner', 'skill-explorer');

UPDATE achievements
SET threshold = 700, description = '累積獲得 700 XP，達到 Lv. 4', rule_version = 2
WHERE id = 'keep-improving';

INSERT INTO achievements (id, name, description, criterion_type, threshold, display_order)
VALUES
  ('exploration-start', '探索起步', '累積獲得 300 XP，達到 Lv. 3', 'total_xp', 300, 2),
  ('skill-adventurer', '技能探索家', '首次通過任一技能路線的最終挑戰', 'final_challenges', 1, 5),
  ('learning-milestone', '學習有成', '累積獲得 1,500 XP，達到 Lv. 5', 'total_xp', 1500, 6),
  ('steady-practice', '日積月累', '累積獲得 3,100 XP，達到 Lv. 6', 'total_xp', 3100, 7),
  ('skilled-practitioner', '熟能生巧', '累積獲得 6,300 XP，達到 Lv. 7', 'total_xp', 6300, 8),
  ('frontend-expert', '前端專家', '累積獲得 12,700 XP，達到 Lv. 8', 'total_xp', 12700, 9),
  ('skill-tree-complete', '技能樹全通關', '完成技能目錄全部節點（目前 132 個），並累積 14,750 XP', 'catalog_completion', 14750, 10);

CREATE FUNCTION eligible_member_achievements(member_id bigint)
RETURNS TABLE (achievement_id varchar, rule_version integer)
LANGUAGE sql STABLE
AS $$
  WITH totals AS (
    SELECT COALESCE((SELECT sum(amount) FROM xp_ledger WHERE user_id = member_id), 0) AS xp,
           (SELECT count(*) FROM user_skill_completions WHERE user_id = member_id) AS skills,
           count(*) AS catalog_size,
           count(completion.skill_id) AS catalog_completed,
           count(completion.skill_id) FILTER (WHERE skill.node_type = 'final-challenge') AS finals
    FROM skills AS skill
    JOIN skill_categories AS category ON category.id = skill.category_id AND category.active
    LEFT JOIN user_skill_completions AS completion
      ON completion.skill_id = skill.id AND completion.user_id = member_id
    WHERE skill.active
  )
  SELECT achievement.id, achievement.rule_version
  FROM achievements AS achievement CROSS JOIN totals
  WHERE achievement.active AND CASE achievement.criterion_type
    WHEN 'total_xp' THEN totals.xp >= achievement.threshold
    WHEN 'completed_skills' THEN totals.skills >= achievement.threshold
    WHEN 'final_challenges' THEN totals.finals >= achievement.threshold
    WHEN 'catalog_completion' THEN totals.catalog_size > 0
      AND totals.catalog_completed = totals.catalog_size AND totals.xp >= achievement.threshold
  END
$$;

WITH thresholds(level, min_xp) AS (
  VALUES (1, 0), (2, 100), (3, 300), (4, 700), (5, 1500), (6, 3100), (7, 6300), (8, 12700)
), member_xp AS (
  SELECT profile.user_id, COALESCE(sum(ledger.amount), 0) AS total_xp
  FROM member_profiles AS profile LEFT JOIN xp_ledger AS ledger USING (user_id)
  GROUP BY profile.user_id
), levels AS (
  SELECT member_xp.user_id, max(thresholds.level) AS level
  FROM member_xp JOIN thresholds ON member_xp.total_xp >= thresholds.min_xp
  GROUP BY member_xp.user_id
)
UPDATE member_profiles AS profile SET level = levels.level, updated_at = now()
FROM levels WHERE profile.user_id = levels.user_id AND profile.level IS DISTINCT FROM levels.level;

WITH ledger_sources AS (
  SELECT DISTINCT ON (user_id) user_id, event_id::text AS source_id
  FROM xp_ledger ORDER BY user_id, event_id
), completion_sources AS (
  SELECT DISTINCT ON (user_id) user_id, first_passed_attempt_id::text AS source_id
  FROM user_skill_completions ORDER BY user_id, first_passed_attempt_id
), sources AS (
  SELECT user_id, ledger_sources.source_id AS ledger_id, completion_sources.source_id AS completion_id
  FROM ledger_sources FULL JOIN completion_sources USING (user_id)
)
INSERT INTO member_achievements (user_id, achievement_id, source_type, source_id, rule_version)
SELECT sources.user_id, eligible.achievement_id,
       CASE WHEN achievement.criterion_type IN ('total_xp', 'catalog_completion')
            THEN 'xp_ledger' ELSE 'skill_completion' END,
       CASE WHEN achievement.criterion_type IN ('total_xp', 'catalog_completion')
            THEN sources.ledger_id ELSE sources.completion_id END,
       eligible.rule_version
FROM sources
CROSS JOIN LATERAL eligible_member_achievements(sources.user_id) AS eligible
JOIN achievements AS achievement ON achievement.id = eligible.achievement_id
ON CONFLICT (user_id, achievement_id) DO NOTHING;
