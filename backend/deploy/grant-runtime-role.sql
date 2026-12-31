-- Run once as a database owner after migrations have created the tables.
-- Set the runtime password interactively with `\password skill_tree_runtime` in psql.
-- Set the XP worker password interactively with `\password skill_tree_xp_worker` in psql.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'skill_tree_runtime') THEN
    CREATE ROLE skill_tree_runtime
      LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'skill_tree_xp_worker') THEN
    CREATE ROLE skill_tree_xp_worker
      LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;
END
$$;

ALTER ROLE skill_tree_runtime
  LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
ALTER ROLE skill_tree_xp_worker
  LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;

-- Re-running this script removes this role's old direct grants before
-- applying the current allowlist, so revoked access does not survive a change.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM skill_tree_runtime;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM skill_tree_runtime;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM skill_tree_xp_worker;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM skill_tree_xp_worker;

SELECT format('GRANT CONNECT ON DATABASE %I TO skill_tree_runtime', current_database()) \gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO skill_tree_xp_worker', current_database()) \gexec
GRANT USAGE ON SCHEMA public TO skill_tree_runtime;
GRANT USAGE ON SCHEMA public TO skill_tree_xp_worker;

-- Runtime queries and mutations used by the current API.
GRANT SELECT (id, email_normalized, password_hash, email_verified_at, suspended_at, deleted_at, created_at)
  ON TABLE users TO skill_tree_runtime;
GRANT INSERT (email_normalized, password_hash, email_verified_at) ON TABLE users TO skill_tree_runtime;
GRANT UPDATE (email_normalized, password_hash, email_verified_at, suspended_at, deleted_at, created_at, updated_at) ON TABLE users TO skill_tree_runtime;
GRANT SELECT (user_id, nickname, avatar_id, role, level, route, onboarding_completed)
  ON TABLE member_profiles TO skill_tree_runtime;
GRANT INSERT (user_id, nickname, avatar_id, onboarding_completed, updated_at)
  ON TABLE member_profiles TO skill_tree_runtime;
GRANT UPDATE (nickname, avatar_id, route, onboarding_completed, updated_at) ON TABLE member_profiles TO skill_tree_runtime;
GRANT SELECT (id, user_id, token_hash, expires_at) ON TABLE member_sessions TO skill_tree_runtime;
GRANT INSERT (user_id, token_hash, expires_at) ON TABLE member_sessions TO skill_tree_runtime;
GRANT DELETE ON TABLE member_sessions TO skill_tree_runtime;
GRANT SELECT (id, user_id, token_hash, purpose, created_at, expires_at, used_at, attempt_count) ON TABLE email_tokens TO skill_tree_runtime;
GRANT INSERT (user_id, token_hash, purpose, expires_at) ON TABLE email_tokens TO skill_tree_runtime;
GRANT UPDATE (used_at, attempt_count) ON TABLE email_tokens TO skill_tree_runtime;
GRANT DELETE ON TABLE email_tokens TO skill_tree_runtime;
GRANT SELECT (id, username, email_normalized, role, password_hash, disabled_at, created_at) ON TABLE admin_accounts TO skill_tree_runtime;
GRANT INSERT (username, email_normalized, password_hash, role) ON TABLE admin_accounts TO skill_tree_runtime;
GRANT UPDATE (role, disabled_at, updated_at) ON TABLE admin_accounts TO skill_tree_runtime;
GRANT SELECT (id, email_normalized, role, token_hash, created_by, accepted_admin_id, created_at, expires_at, accepted_at, revoked_at)
  ON TABLE admin_invites TO skill_tree_runtime;
GRANT INSERT (email_normalized, role, token_hash, created_by, expires_at)
  ON TABLE admin_invites TO skill_tree_runtime;
GRANT UPDATE (accepted_admin_id, accepted_at, revoked_at) ON TABLE admin_invites TO skill_tree_runtime;
GRANT SELECT (admin_id, token_hash, expires_at) ON TABLE admin_sessions TO skill_tree_runtime;
GRANT INSERT (admin_id, token_hash, expires_at) ON TABLE admin_sessions TO skill_tree_runtime;
GRANT DELETE ON TABLE admin_sessions TO skill_tree_runtime;
GRANT INSERT (admin_id, action, target_type, target_id, metadata) ON TABLE admin_audit_log TO skill_tree_runtime;
GRANT SELECT (scope, subject_hash, failure_count, first_failure_at, blocked_until, last_sent_at)
  ON TABLE auth_rate_limits TO skill_tree_runtime;
GRANT INSERT (scope, subject_hash, failure_count, first_failure_at, last_sent_at, updated_at)
  ON TABLE auth_rate_limits TO skill_tree_runtime;
GRANT UPDATE (failure_count, first_failure_at, blocked_until, last_sent_at, updated_at)
  ON TABLE auth_rate_limits TO skill_tree_runtime;
GRANT DELETE ON TABLE auth_rate_limits TO skill_tree_runtime;
GRANT SELECT (user_id, provider) ON TABLE member_auth_identities TO skill_tree_runtime;
GRANT DELETE ON TABLE member_auth_identities TO skill_tree_runtime;
GRANT SELECT ON TABLE skill_categories, skills, skill_prerequisites TO skill_tree_runtime;
GRANT SELECT ON TABLE skill_catalog_versions, skill_catalog_node_types, skill_catalog_state TO skill_tree_runtime;
GRANT SELECT, INSERT, UPDATE ON TABLE questions TO skill_tree_runtime;
GRANT SELECT ON TABLE quiz_attempts, quiz_attempt_questions, user_skill_completions,
  user_progress_revisions, xp_ledger TO skill_tree_runtime;
GRANT INSERT (
  id, user_id, skill_id, catalog_version, status, total_questions,
  skill_title_snapshot, idempotency_key, idempotency_fingerprint
) ON TABLE quiz_attempts TO skill_tree_runtime;
GRANT UPDATE (status, correct_count, passed, completed_at)
  ON TABLE quiz_attempts TO skill_tree_runtime;
GRANT INSERT (
  attempt_id, question_id, ordinal, prompt_snapshot, code_snippet_snapshot, choices_snapshot,
  correct_choice_snapshot, explanation_snapshot, answer_mode_snapshot,
  correct_choices_snapshot, choice_explanations_snapshot
) ON TABLE quiz_attempt_questions TO skill_tree_runtime;
GRANT UPDATE (selected_choice, selected_choices, answered_at)
  ON TABLE quiz_attempt_questions TO skill_tree_runtime;
GRANT INSERT (user_id, skill_id, first_passed_attempt_id) ON TABLE user_skill_completions TO skill_tree_runtime;
GRANT INSERT (user_id, revision, updated_at) ON TABLE user_progress_revisions TO skill_tree_runtime;
GRANT UPDATE (revision, updated_at) ON TABLE user_progress_revisions TO skill_tree_runtime;
GRANT SELECT (event_id, user_id, status, source_type, source_id, event_type, amount, payload), INSERT
  (event_id, user_id, source_type, source_id, event_type, amount, payload)
  ON TABLE xp_outbox TO skill_tree_runtime;

-- Member notifications.
GRANT SELECT (
  id, user_id, type, event_key, title, message,
  created_at, read_at, cleared_at
) ON TABLE public.member_notifications
  TO skill_tree_runtime, skill_tree_xp_worker;

GRANT INSERT (
  id, user_id, type, event_key, title, message
) ON TABLE public.member_notifications
  TO skill_tree_runtime, skill_tree_xp_worker;

GRANT UPDATE (read_at, cleared_at)
  ON TABLE public.member_notifications
  TO skill_tree_runtime;
GRANT DELETE ON TABLE public.member_notifications TO skill_tree_runtime;

-- Dedicated least-privilege credential for the D XP Outbox worker.
GRANT SELECT ON TABLE xp_outbox TO skill_tree_xp_worker;
GRANT UPDATE (
  status, attempts, available_at, processed_at, amount, last_error,
  last_error_code, last_failed_at, terminal_at, lease_token, lease_expires_at
) ON TABLE xp_outbox TO skill_tree_xp_worker;
GRANT SELECT (user_id, level)
  ON TABLE member_profiles TO skill_tree_xp_worker;
GRANT INSERT (user_id, level, updated_at)
  ON TABLE member_profiles TO skill_tree_xp_worker;
GRANT UPDATE (level, updated_at)
  ON TABLE member_profiles TO skill_tree_xp_worker;
GRANT SELECT ON TABLE xp_ledger TO skill_tree_xp_worker;
GRANT INSERT (event_id, user_id, amount, reason) ON TABLE xp_ledger TO skill_tree_xp_worker;
GRANT SELECT ON TABLE skill_catalog_node_types TO skill_tree_xp_worker;
-- XP posting also keeps the member's cached level synchronized with its ledger balance.
GRANT SELECT (user_id) ON TABLE member_profiles TO skill_tree_xp_worker;
GRANT INSERT (user_id, level, updated_at) ON TABLE member_profiles TO skill_tree_xp_worker;
GRANT UPDATE (level, updated_at) ON TABLE member_profiles TO skill_tree_xp_worker;
GRANT SELECT (id, active) ON TABLE skill_categories TO skill_tree_xp_worker;
GRANT SELECT (id, category_id, active, node_type) ON TABLE skills TO skill_tree_xp_worker;
GRANT SELECT ON TABLE user_learning_activity_history TO skill_tree_runtime;
-- The development workbench exposes only migration names/timestamps, never checksums or SQL.
GRANT SELECT (name, applied_at) ON TABLE schema_migrations TO skill_tree_runtime;

-- Achievement evaluation and member achievement lookup.
GRANT SELECT (
  id, active, name, description, criterion_type, threshold, rule_version
) ON TABLE public.achievements TO skill_tree_xp_worker;
GRANT SELECT (id, name, description, criterion_type, threshold, display_order, rule_version, active)
  ON TABLE public.achievements TO skill_tree_runtime;
GRANT SELECT (user_id, achievement_id, earned_at),
      INSERT (user_id, achievement_id, source_type, source_id, rule_version)
  ON TABLE public.member_achievements TO skill_tree_xp_worker, skill_tree_runtime;
GRANT SELECT (user_id, skill_id)
  ON TABLE public.user_skill_completions TO skill_tree_xp_worker;

-- Identity sequences needed by the runtime, including single-use admin invitations.
GRANT USAGE, SELECT ON SEQUENCE users_id_seq, member_sessions_id_seq, email_tokens_id_seq,
  admin_accounts_id_seq, admin_invites_id_seq, admin_sessions_id_seq,
  admin_audit_log_id_seq, questions_id_seq TO skill_tree_runtime;
GRANT USAGE, SELECT ON SEQUENCE xp_ledger_id_seq TO skill_tree_xp_worker;

-- Deliberately do not grant schema_migrations checksums, DDL, TRUNCATE, or future tables here.
-- Add explicit grants when a reviewed migration introduces a new runtime data path.
