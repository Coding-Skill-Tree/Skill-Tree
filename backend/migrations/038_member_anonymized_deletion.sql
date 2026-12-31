ALTER TABLE users
  ADD COLUMN deleted_at TIMESTAMPTZ;

CREATE INDEX users_active_created_idx
  ON users (created_at DESC, id DESC)
  WHERE deleted_at IS NULL;

COMMENT ON COLUMN users.deleted_at IS
  'Account personal data was removed while anonymized learning history and XP were retained.';
