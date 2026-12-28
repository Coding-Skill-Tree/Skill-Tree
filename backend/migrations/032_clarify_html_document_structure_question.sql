-- 032_clarify_html_document_structure_question.sql
-- Replace a generic prompt with a self-contained question about the supplied HTML document.
BEGIN;

UPDATE questions
SET prompt = '檢查這份 HTML 文件結構，對 head 與 body 的判讀何者正確？',
    updated_at = now()
WHERE question_bank_code = 'H02-Q009'
  AND prompt = '以下文件哪項說明正確？';

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM questions WHERE question_bank_code = 'H02-Q009'
      AND prompt = '檢查這份 HTML 文件結構，對 head 與 body 的判讀何者正確？') <> 1 THEN
    RAISE EXCEPTION 'H02-Q009 prompt correction failed';
  END IF;
END;
$$;

COMMIT;
