import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildProgressiveQuestionBank,
  validateProgressiveQuestionBank,
} from '../src/data/progressive-question-bank.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const projectDirectory = path.resolve(backendDirectory, '..');
const sourceBankPath = path.join(projectDirectory, 'docs/question-bank/bank-v2.3.json');
const outputBankPath = path.join(projectDirectory, 'docs/question-bank/bank-v2.5.json');
const migrationPath = path.join(backendDirectory, 'migrations/024_question_bank_v2_5_content_corrections.sql');

const sourceBank = JSON.parse(await readFile(sourceBankPath, 'utf8'));
const bank = buildProgressiveQuestionBank(sourceBank);
const validationErrors = validateProgressiveQuestionBank(bank);
if (validationErrors.length) {
  throw new Error(`Question bank validation failed\n${validationErrors.slice(0, 100).join('\n')}`);
}

const records = bank.questions.map((question) => ({
  id: question.id,
  skillId: question.skillId,
  questionType: question.questionType,
  progressionLevel: question.progressionLevel,
  prompt: question.prompt,
  codeSnippet: question.codeSnippet,
  choices: question.choices,
  correctChoices: question.correctChoices,
  choiceExplanations: question.choiceExplanations,
  explanation: question.explanation,
  difficulty: question.difficulty,
  status: question.status,
  sourceRefs: question.sourceRefs,
  authorship: question.authorship,
}));

const questionJson = JSON.stringify(records);
const sql = `-- Skill Tree V2.5 question bank content corrections, generated 2026-12-22.
-- Adds a five-level teaching progression and updates the existing 681 coded questions.
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS question_type TEXT,
  ADD COLUMN IF NOT EXISTS progression_level SMALLINT,
  ADD COLUMN IF NOT EXISTS code_snippet TEXT;

ALTER TABLE quiz_attempt_questions
  ADD COLUMN IF NOT EXISTS code_snippet_snapshot TEXT;

CREATE TEMPORARY TABLE skill_tree_question_bank_v25 ON COMMIT DROP AS
SELECT * FROM jsonb_to_recordset($skill_tree_question_bank_v25$${questionJson}$skill_tree_question_bank_v25$::jsonb)
AS revision(
  id TEXT,
  "skillId" TEXT,
  "questionType" TEXT,
  "progressionLevel" SMALLINT,
  prompt TEXT,
  "codeSnippet" TEXT,
  choices JSONB,
  "correctChoices" JSONB,
  "choiceExplanations" JSONB,
  explanation TEXT,
  difficulty TEXT,
  status TEXT,
  "sourceRefs" JSONB,
  authorship TEXT
);

UPDATE questions question
SET question_type = revision."questionType",
    progression_level = revision."progressionLevel",
    prompt = revision.prompt,
    code_snippet = revision."codeSnippet",
    choices = revision.choices,
    correct_choice = (revision."correctChoices" ->> 0)::SMALLINT,
    correct_choices = revision."correctChoices",
    answer_mode = 'single',
    choice_explanations = revision."choiceExplanations",
    explanation = revision.explanation,
    difficulty = revision.difficulty,
    status = revision.status,
    source_refs = revision."sourceRefs",
    authorship = revision.authorship,
    updated_at = now()
FROM skill_tree_question_bank_v25 revision
WHERE question.question_bank_code = revision.id
  AND question.skill_id = revision."skillId";

DO $$
DECLARE
  expected_count INTEGER := ${records.length};
  matched_count INTEGER;
  valid_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO matched_count FROM skill_tree_question_bank_v25;
  SELECT COUNT(*) INTO valid_count
  FROM questions question
  JOIN skill_tree_question_bank_v25 revision
    ON question.question_bank_code = revision.id
   AND question.skill_id = revision."skillId"
  WHERE question.question_type = revision."questionType"
    AND question.progression_level = revision."progressionLevel"
    AND question.prompt = revision.prompt
    AND question.choices = revision.choices
    AND question.correct_choices = revision."correctChoices"
    AND question.code_snippet IS NOT DISTINCT FROM revision."codeSnippet";

  IF matched_count <> expected_count OR valid_count <> expected_count THEN
    RAISE EXCEPTION 'V2.5 question bank mismatch. Expected %, staged %, verified %',
      expected_count, matched_count, valid_count;
  END IF;

  IF EXISTS (
    SELECT 1 FROM questions question
    JOIN skill_tree_question_bank_v25 revision
      ON question.question_bank_code = revision.id
     AND question.skill_id = revision."skillId"
    WHERE question.progression_level NOT BETWEEN 1 AND 5
       OR question.question_type IS NULL
       OR jsonb_array_length(question.choices) NOT BETWEEN 4 AND 5
       OR jsonb_array_length(question.correct_choices) <> 1
       OR jsonb_array_length(question.choice_explanations) <> jsonb_array_length(question.choices)
  ) THEN
    RAISE EXCEPTION 'V2.5 question bank failed content or progression checks';
  END IF;
END;
$$;
`;

await writeFile(outputBankPath, `${JSON.stringify(bank, null, 2)}\n`);
await writeFile(migrationPath, sql);
console.log(`Prepared ${bank.questions.length} questions across ${bank.counts.activeSkillCount} skills.`);
console.log(`Wrote docs/question-bank/bank-v2.5.json and backend/migrations/024_question_bank_v2_5_content_corrections.sql.`);
