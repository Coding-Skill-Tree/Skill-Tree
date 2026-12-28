-- 035_reviewed_git_remote_diagnostics_question.sql
-- Replace an invalid-command distractor with a plausible but irrelevant Git identity diagnosis.
BEGIN;

UPDATE questions
SET choices = jsonb_set(choices, '{2}', to_jsonb('執行 `git config user.email`，再重試 push；這會修正 Repository not found 的寫入權限。'::text)),
    choice_explanations = jsonb_set(choice_explanations, '{2}', to_jsonb('`user.email` 是 commit 作者資料，不會修正 remote URL 或 GitHub repository 寫入權限。'::text)),
    updated_at = now()
WHERE question_bank_code = 'G16-Q009'
  AND choices->>2 = '執行 `git restore --hard` 重新建立 origin remote。';

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM questions
      WHERE question_bank_code = 'G16-Q009'
        AND choices->>2 = '執行 `git config user.email`，再重試 push；這會修正 Repository not found 的寫入權限。'
        AND choice_explanations->>2 = '`user.email` 是 commit 作者資料，不會修正 remote URL 或 GitHub repository 寫入權限。'
        AND jsonb_array_length(choices) = 3
        AND jsonb_array_length(choice_explanations) = 3
        AND correct_choices = '[0]'::jsonb) <> 1 THEN
    RAISE EXCEPTION 'G16-Q009 update or postflight validation failed';
  END IF;
END;
$$;

COMMIT;
