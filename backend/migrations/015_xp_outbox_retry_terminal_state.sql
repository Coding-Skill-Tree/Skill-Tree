ALTER TABLE xp_outbox
  ADD COLUMN last_failed_at TIMESTAMPTZ,
  ADD COLUMN last_error_code VARCHAR(80),
  ADD COLUMN terminal_at TIMESTAMPTZ,
  ADD CONSTRAINT xp_outbox_terminal_status_check
    CHECK (terminal_at IS NULL OR status = 'failed');

-- Under the adopted five-claim policy, old failed rows at or beyond the cap
-- are terminal. Expired processing rows at the cap are recovered as terminal;
-- active leases remain untouched so their current owners can finish.
UPDATE xp_outbox
SET status = 'failed',
    terminal_at = COALESCE(terminal_at, now()),
    last_failed_at = COALESCE(last_failed_at, now()),
    last_error_code = COALESCE(last_error_code, 'MAX_ATTEMPTS_REACHED'),
    last_error = COALESCE(last_error, 'Event reached the automatic retry limit'),
    lease_token = NULL,
    lease_expires_at = NULL
WHERE attempts >= 5
  AND (
    status = 'failed'
    OR (status = 'processing' AND (lease_expires_at IS NULL OR lease_expires_at <= now()))
  );

DROP INDEX xp_outbox_retry_claim_idx;
CREATE INDEX xp_outbox_retry_claim_idx
  ON xp_outbox(available_at, created_at)
  WHERE status IN ('pending', 'failed')
    AND terminal_at IS NULL
    AND attempts < 5;

COMMENT ON COLUMN xp_outbox.last_failed_at IS
  'Timestamp of the most recent processing failure or final expired-lease recovery.';
COMMENT ON COLUMN xp_outbox.last_error_code IS
  'Stable, non-sensitive worker failure code for retry diagnosis.';
COMMENT ON COLUMN xp_outbox.terminal_at IS
  'Non-NULL when status=failed is terminal and excluded from automatic claims.';
