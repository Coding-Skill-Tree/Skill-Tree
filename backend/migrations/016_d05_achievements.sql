CREATE TABLE achievements (
  id VARCHAR(80) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  criterion_type VARCHAR(32) NOT NULL
    CHECK (criterion_type IN ('total_xp', 'completed_skills')),
  threshold BIGINT NOT NULL CHECK (threshold > 0),
  display_order SMALLINT NOT NULL UNIQUE CHECK (display_order > 0),
  rule_version INTEGER NOT NULL DEFAULT 1 CHECK (rule_version > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE member_achievements (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id VARCHAR(80) NOT NULL REFERENCES achievements(id) ON DELETE RESTRICT,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source_type VARCHAR(32) NOT NULL
    CHECK (source_type IN ('xp_ledger', 'skill_completion')),
  source_id VARCHAR(128) NOT NULL CHECK (length(btrim(source_id)) > 0),
  rule_version INTEGER NOT NULL CHECK (rule_version > 0),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX member_achievements_user_earned_idx
  ON member_achievements(user_id, earned_at, achievement_id);

INSERT INTO achievements (id, name, description, criterion_type, threshold, display_order, rule_version)
VALUES
  ('first-steps', '初次啟程', '累積獲得 100 XP', 'total_xp', 100, 1, 1),
  ('learning-beginner', '學習新手', '完成 1 個技能', 'completed_skills', 1, 2, 1),
  ('steady-growth', '穩定成長', '完成 5 個技能', 'completed_skills', 5, 3, 1),
  ('keep-improving', '持續精進', '累積獲得 500 XP', 'total_xp', 500, 4, 1),
  ('skill-explorer', '技能探索者', '完成 10 個技能', 'completed_skills', 10, 5, 1)
ON CONFLICT (id) DO NOTHING;

COMMENT ON TABLE achievements IS
  'Versioned achievement definitions; rule changes are introduced by new migrations.';
COMMENT ON TABLE member_achievements IS
  'Immutable first-award records; the composite key prevents duplicate awards per member.';
COMMENT ON COLUMN member_achievements.source_type IS
  'Trigger that caused evaluation: posted XP ledger entry or first skill completion.';
COMMENT ON COLUMN member_achievements.rule_version IS
  'Definition rule version captured when this member first earned the achievement.';
