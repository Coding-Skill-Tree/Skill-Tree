CREATE TABLE member_notifications (
  id UUID PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('skill_unlocked', 'achievement_earned', 'level_up')),
  event_key TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ,
  cleared_at TIMESTAMPTZ,
  CONSTRAINT member_notifications_user_type_event_unique UNIQUE (user_id, type, event_key)
);

CREATE INDEX member_notifications_user_visible_created_idx
  ON member_notifications (user_id, created_at DESC)
  WHERE cleared_at IS NULL;
