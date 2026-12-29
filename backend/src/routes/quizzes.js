import { Router } from "express";
import { sendSuccess } from "../lib/api-response.js";
import { requireMember } from "../middleware/require-member.js";
import { validationError, HttpError } from "../lib/http-error.js";
import { pool } from "../db/pool.js";
import { selectQuestions } from "../lib/quiz-utils.js";
import { randomUUID, createHash } from "node:crypto";
import {
  readActiveCatalogVersion,
  readNewlyUnlockedSkills,
  recordSkillCompletion,
} from "../services/progress-service.js";
import { getQuizAvailability } from "../services/question-bank.js";
import { enqueueSkillFirstPassXpEvent } from "../services/xp-outbox.js";
import { runXpOutboxBatch } from "../services/xp-worker.js";
import { getQuizAttemptXpStatus } from "../services/xp-service.js";

export const quizzesRouter = Router();

// ===========================================================================
//1. 建立測驗API

quizzesRouter.post(
  "/quizzes/attempts",
  requireMember,
  async (request, response, next) => {
    let client;
    let transactionStarted = false;
    let discardClient = false;

    try {
      const body = request.body ?? {};
      const skillId = body.skillId;
      const idempotencyKey = request.get("Idempotency-Key");
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      if (
        typeof idempotencyKey !== "string" ||
        idempotencyKey.length !== 36 ||
        !uuidPattern.test(idempotencyKey)
      ) {
        throw validationError({
          idempotencyKey: "Idempotency-Key 格式不正確",
        });
      }

      if (
        typeof skillId !== "string" ||
        skillId.trim().length === 0 ||
        skillId.length > 80 ||
        skillId !== skillId.trim()
      ) {
        throw validationError({
          skillId: "技能ID必須為非空字串、不得含前後空白，且不得超過80個字元",
        });
      }
      const idempotencyFingerprint = createHash("sha256")
        .update(JSON.stringify({ skillId }))
        .digest();

      const userId = request.member.id;
      client = await pool.connect();

      await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
      transactionStarted = true;

      const memberLockResult = await client.query(
        `SELECT id
   FROM users
   WHERE id = $1
     AND suspended_at IS NULL
   FOR UPDATE`,
        [userId],
      );

      if (!memberLockResult.rows[0]) {
        throw new HttpError(401, "UNAUTHENTICATED", "尚未登入");
      }

      const existingAttemptResult = await client.query(
        `SELECT id AS "attemptId",
        skill_id AS "skillId",
        total_questions AS "totalCount",
        status,
        started_at AS "createdAt",
        idempotency_fingerprint AS "idempotencyFingerprint"
        FROM quiz_attempts
        WHERE user_id = $1
        AND idempotency_key = $2`,
        [userId, idempotencyKey],
      );
      const existingAttempt = existingAttemptResult.rows[0];
      if (existingAttempt) {
        if (
          !existingAttempt.idempotencyFingerprint.equals(idempotencyFingerprint)
        ) {
          throw new HttpError(
            409,
            "IDEMPOTENCY_KEY_CONFLICT",
            "相同 Idempotency-key 不可用於不同請求",
          );
        }
        await client.query("COMMIT");
        transactionStarted = false;
        return sendSuccess(
          response,
          {
            attemptId: existingAttempt.attemptId,
            skillId: existingAttempt.skillId,
            totalCount: existingAttempt.totalCount,
            passingScore: 80,
            status: existingAttempt.status,
            createdAt: existingAttempt.createdAt,
          },
          200,
        );
      }

      const skillResult = await client.query(
        `SELECT s.id AS "skillId",
        s.title,
        s.active AS "skillActive",
        c.active AS "categoryActive"
        FROM skills s
        JOIN skill_categories c ON c.id = s.category_id
        WHERE s.id = $1`,
        [skillId],
      );

      const skill = skillResult.rows[0];

      if (!skill || !skill.skillActive || !skill.categoryActive) {
        throw new HttpError(404, "SKILL_NOT_FOUND", "技能不存在或已停用");
      }

      const quizAvailability = await getQuizAvailability(client, {
        userId,
        skillId,
        requiredQuestionCount: 5,
      });
      if (quizAvailability.reason === "SKILL_NOT_FOUND") {
        throw new HttpError(404, "SKILL_NOT_FOUND", "技能不存在或尚未啟用");
      }
      const missingPrerequisiteSkillIds =
        quizAvailability.missingPrerequisiteSkillIds;
      if (quizAvailability.reason === "SKILL_LOCKED") {
        throw new HttpError(403, "SKILL_LOCKED", "尚未完成先修技能", {
          missingPrerequisiteSkillIds,
        });
      }

      const questionResult = await client.query(
        `SELECT id::text AS "questionId",
          prompt,
          code_snippet AS "codeSnippet",
          choices,
          progression_level AS "progressionLevel",
          answer_mode AS "answerMode",
          correct_choice AS "correctChoice",
          correct_choices AS "correctChoices",
          explanation,
          choice_explanations AS "choiceExplanations"
   FROM questions
   WHERE skill_id = $1
     AND active = true
     AND status = 'published'
     AND deleted_at IS NULL
     AND is_demo = false
     AND answer_mode = 'single'
     AND jsonb_array_length(choices) = 3
     AND correct_choices IN (
       '[0]'::jsonb,
       '[1]'::jsonb,
       '[2]'::jsonb
     )
     AND jsonb_array_length(choice_explanations) = 3
     AND btrim(prompt) <> ''
     AND btrim(explanation) <> ''
     AND NOT EXISTS (
       SELECT 1
       FROM jsonb_array_elements(
         choices || choice_explanations
       ) AS item(value)
       WHERE jsonb_typeof(item.value) <> 'string'
          OR btrim(item.value #>> '{}') = ''
     )`,
        [skillId],
      );

      const availableCount = questionResult.rows.length;
      const requiredQuestionCount = quizAvailability.requiredQuestionCount;

      if (availableCount < requiredQuestionCount) {
        throw new HttpError(409, "INSUFFICIENT_QUESTIONS", "有效題目數量不足", {
          availableCount,
          requiredCount: requiredQuestionCount,
        });
      }
      const selectedQuestions = selectQuestions(
        questionResult.rows,
        requiredQuestionCount,
      );

      const catalogVersion = await readActiveCatalogVersion(client);

      await client.query(
        `UPDATE quiz_attempts
        SET status = 'cancelled'
        WHERE user_id = $1
        AND skill_id = $2
        AND status = 'in_progress'`,
        [userId, skillId],
      );

      const skillTitleSnapshot = skill.title?.trim() || skillId;
      const attemptId = randomUUID();
      const attemptResult = await client.query(
        `INSERT INTO quiz_attempts (id, user_id, skill_id, catalog_version, status, total_questions, skill_title_snapshot, idempotency_key, idempotency_fingerprint)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id AS "attemptId", started_at AS "createdAt"`,
        [
          attemptId,
          userId,
          skillId,
          catalogVersion,
          "in_progress",
          selectedQuestions.length,
          skillTitleSnapshot,
          idempotencyKey,
          idempotencyFingerprint,
        ],
      );

      for (let i = 0; i < selectedQuestions.length; i++) {
        const question = selectedQuestions[i];
        await client.query(
          `INSERT INTO quiz_attempt_questions (
        attempt_id, question_id, ordinal, prompt_snapshot, code_snippet_snapshot, choices_snapshot, correct_choice_snapshot, explanation_snapshot, answer_mode_snapshot, correct_choices_snapshot, choice_explanations_snapshot)
        VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10::jsonb, $11::jsonb)`,
          [
            attemptId,
            question.questionId,
            i + 1,
            question.prompt,
            question.codeSnippet ?? null,
            JSON.stringify(question.choices),
            question.correctChoice,
            question.explanation,
            question.answerMode,
            JSON.stringify(question.correctChoices),
            JSON.stringify(question.choiceExplanations),
          ],
        );
      }

      await client.query("COMMIT");
      transactionStarted = false;

      sendSuccess(
        response,
        {
          attemptId: attemptResult.rows[0].attemptId,
          skillId: skillId,
          totalCount: selectedQuestions.length,
          passingScore: 80,
          status: "in_progress",
          createdAt: attemptResult.rows[0].createdAt,
        },
        201,
      );
    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
          transactionStarted = false;
        } catch (rollbackError) {
          console.error("Quiz transaction rollback failed:", rollbackError);
          discardClient = true;
        }
      } else if (client) {
        discardClient = true;
      }
      next(error);
    } finally {
      client?.release(discardClient);
    }
  },
);

// ===========================================================================
//2. 取得測驗題目API

quizzesRouter.get(
  "/quizzes/attempts/:attemptId",
  requireMember,

  async (request, response, next) => {
    let client;
    let transactionStarted = false;
    let discardClient = false;

    try {
      const attemptId = request.params.attemptId;
      const userId = request.member.id;
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidPattern.test(attemptId)) {
        throw validationError({
          attemptId: "attemptId 格式不正確",
        });
      }
      client = await pool.connect();
      await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      transactionStarted = true;

      const attemptResult = await client.query(
        `SELECT id AS "attemptId",
        skill_id AS "skillId",
        total_questions AS "totalCount",
        status
        FROM quiz_attempts
        WHERE id = $1
        AND user_id = $2`,
        [attemptId, userId],
      );

      if (attemptResult.rows.length === 0) {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到此測驗");
      }
      const attempt = attemptResult.rows[0];
      if (attempt.status === "cancelled") {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到此測驗");
      }

      const questionResult = await client.query(
        `SELECT question_id::text AS "questionId",
        ordinal,
        prompt_snapshot AS "prompt",
        code_snippet_snapshot AS "codeSnippet",
        choices_snapshot AS "choices",
        answer_mode_snapshot AS "answerMode",
        selected_choices AS "selectedChoices",
        correct_choices_snapshot AS "correctChoices",
        answered_at AS "answeredAt"
        FROM quiz_attempt_questions
        WHERE attempt_id = $1
        ORDER BY ordinal ASC`,
        [attemptId],
      );
      const isOrdinalValid = questionResult.rows.every(
        (question, index) => question.ordinal === index + 1,
      );
      if (
        questionResult.rows.length !== attempt.totalCount ||
        attempt.totalCount !== 5 ||
        !isOrdinalValid
      ) {
        throw new HttpError(500, "INTERNAL_ERROR", "暫時無法取得測驗資料");
      }

      await client.query("COMMIT");
      transactionStarted = false;

      const questions = questionResult.rows.map((question) => {
        const isAnswered = question.answeredAt != null;
        let answer = null;

        if (isAnswered) {
          const isSelectedValid =
            Array.isArray(question.selectedChoices) &&
            question.selectedChoices.length === 1 &&
            Number.isInteger(question.selectedChoices[0]) && question.selectedChoices[0] >= 0 && question.selectedChoices[0] < question.choices.length;
          const isCorrectValid =
            Array.isArray(question.correctChoices) &&
            question.correctChoices.length === 1 &&
            Number.isInteger(question.correctChoices[0]) && question.correctChoices[0] >= 0 && question.correctChoices[0] < question.choices.length;
          if (!isSelectedValid || !isCorrectValid) {
            throw new HttpError(500, "INTERNAL_ERROR", "暫時無法取得測驗資料");
          }

          answer = {
            selectedChoices: question.selectedChoices,
          };
        }
        return {
          ordinal: question.ordinal,
          prompt: question.prompt,
          codeSnippet: question.codeSnippet ?? "",
          answerMode: question.answerMode,
          choices: question.choices,
          answer,
        };
      });
      const answeredCount = questions.filter(
        (question) => question.answer !== null,
      ).length;
      sendSuccess(response, {
        attemptId: attempt.attemptId,
        skillId: attempt.skillId,
        totalCount: attempt.totalCount,
        passingScore: 80,
        status: attempt.status,
        answeredCount: answeredCount,
        questions: questions,
      });
    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
          transactionStarted = false;
        } catch (rollbackError) {
          console.error("Quiz transaction rollback failed:", rollbackError);
          discardClient = true;
        }
      } else if (client) {
        discardClient = true;
      }
      next(error);
    } finally {
      client?.release(discardClient);
    }
  },
);

// ===========================================================================
//3. 提交測驗答案API

quizzesRouter.post(
  "/quizzes/attempts/:attemptId/answers",
  requireMember,

  async (request, response, next) => {
    let client;
    let transactionStarted = false;
    let discardClient = false;

    try {
      const attemptId = request.params.attemptId;
      const userId = request.member.id;
      const body = request.body ?? {};
      const ordinal = body.ordinal;
      const selectedChoices = body.selectedChoices;
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      if (!uuidPattern.test(attemptId)) {
        throw validationError({
          attemptId: "attemptId 格式不正確",
        });
      }

      if (!Number.isInteger(ordinal) || ordinal < 1 || ordinal > 5) {
        throw validationError({
          ordinal: "必須為 1~5 的整數",
        });
      }
      if (
        !Array.isArray(selectedChoices) ||
        selectedChoices.length !== 1 ||
        !Number.isInteger(selectedChoices[0]) || selectedChoices[0] < 0 || selectedChoices[0] > 4
      ) {
        throw validationError({
          selectedChoices: "必須包含一個 0~4 的整數索引",
        });
      }
      client = await pool.connect();
      await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
      transactionStarted = true;
      const memberLockResult = await client.query(
        `SELECT id
   FROM users
   WHERE id = $1
     AND suspended_at IS NULL
   FOR UPDATE`,
        [userId],
      );

      if (!memberLockResult.rows[0]) {
        throw new HttpError(401, "UNAUTHENTICATED", "尚未登入");
      }

      const attemptResult = await client.query(
        `SELECT id AS "attemptId",
            status,
            total_questions AS "totalCount"
            FROM quiz_attempts
            WHERE id = $1
            AND user_id = $2
            FOR UPDATE`,
        [attemptId, userId],
      );

      const attempt = attemptResult.rows[0];
      if (!attempt) {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到此測驗");
      }
      if (attempt.status === "cancelled") {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到此測驗");
      }
      if (attempt.status === "completed") {
        throw new HttpError(409, "ATTEMPT_COMPLETED", "此測驗已完成");
      }
      if (attempt.totalCount !== 5) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗題目數量異常");
      }

      const questionResult = await client.query(
        `SELECT ordinal,
        answer_mode_snapshot AS "answerMode",
        choices_snapshot AS "choices",
        correct_choices_snapshot AS "correctChoices",
        selected_choices AS "selectedChoices",
        answered_at AS "answeredAt"
        FROM quiz_attempt_questions
        WHERE attempt_id = $1
        AND ordinal = $2
        FOR UPDATE`,
        [attemptId, ordinal],
      );

      const question = questionResult.rows[0];
      if (!question) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗題目資料異常");
      }
      if (
        question.answerMode !== "single" ||
        !Array.isArray(question.choices) ||
        (question.choices.length < 3 || question.choices.length > 5) ||
        !Array.isArray(question.correctChoices) ||
        question.correctChoices.length !== 1 ||
        !Number.isInteger(question.correctChoices[0]) || question.correctChoices[0] < 0 || question.correctChoices[0] >= question.choices.length
      ) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗題目資料異常");
      }
      if (
        !Array.isArray(question.selectedChoices) ||
        (question.answeredAt === null
          ? question.selectedChoices.length !== 0
          : question.selectedChoices.length !== 1 || ![0, 1, 2].includes(question.selectedChoices[0]))
      ) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗題目資料異常");
      }
      const selectedChoice = selectedChoices[0];
      const updateResult = await client.query(
        `UPDATE quiz_attempt_questions
        SET selected_choice = $1,
        selected_choices = $2::jsonb,
        answered_at = NOW()
        WHERE attempt_id = $3
        AND ordinal = $4`,
        [selectedChoice, JSON.stringify(selectedChoices), attemptId, ordinal],
      );
      if (updateResult.rowCount !== 1) {
        throw new HttpError(500, "INTERNAL_ERROR", "作答保存失敗");
      }
      await client.query("COMMIT");
      transactionStarted = false;

      sendSuccess(response, {
        ordinal,
        answer: {
          selectedChoices,
        },
      });
    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
          transactionStarted = false;
        } catch (rollbackError) {
          console.error("Quiz transaction rollback failed:", rollbackError);
          discardClient = true;
        }
      } else if (client) {
        discardClient = true;
      }
      next(error);
    } finally {
      client?.release(discardClient);
    }
  },
);

// ===========================================================================
//API04. 正式測驗
quizzesRouter.post(
  "/quizzes/attempts/:attemptId/complete",
  requireMember,
  async (request, response, next) => {
    let client;
    let transactionStarted = false;
    let discardClient = false;
    try {
      const attemptId = request.params.attemptId;
      const userId = request.member.id;
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidPattern.test(attemptId)) {
        throw validationError({
          attemptId: "attemptId 格式錯誤",
        });
      }

      client = await pool.connect();
      await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
      transactionStarted = true;

      const memberLockResult = await client.query(
        `SELECT id
        FROM users
        WHERE id = $1
        AND suspended_at IS NULL
        FOR UPDATE`,
        [userId],
      );
      if (!memberLockResult.rows[0]) {
        throw new HttpError(401, "UNAUTHENTICATED", "尚未登入");
      }

      const attemptResult = await client.query(
        `SELECT id AS "attemptId",
        skill_id AS "skillId",
        status,
        total_questions AS "totalCount",
        correct_count AS "correctCount",
        passed,
        completed_at AS "completedAt"
        FROM quiz_attempts
        WHERE id = $1
        AND user_id = $2
        FOR UPDATE`,
        [attemptId, userId],
      );
      const attempt = attemptResult.rows[0];
      if (!attempt) {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到此測驗");
      }
      if (attempt.status === "cancelled") {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到此測驗");
      }
      if (attempt.totalCount !== 5) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗題目異常");
      }
      if (attempt.status === "completed") {
        if (
          !Number.isInteger(attempt.correctCount) ||
          attempt.correctCount < 0 ||
          attempt.correctCount > attempt.totalCount ||
          typeof attempt.passed !== "boolean" ||
          !(attempt.completedAt instanceof Date) ||
          !Number.isFinite(attempt.completedAt.getTime()) ||
          attempt.passed !==
            attempt.correctCount * 100 >= attempt.totalCount * 80
        ) {
          throw new HttpError(500, "INTERNAL_ERROR", "測驗成績資料異常");
        }

        await client.query("COMMIT");
        transactionStarted = false;

        return sendSuccess(response, {
          attemptId: attempt.attemptId,
          skillId: attempt.skillId,
          status: attempt.status,
          totalCount: attempt.totalCount,
          correctCount: attempt.correctCount,
          passingScore: 80,
          passed: attempt.passed,
          completedAt: attempt.completedAt,
          newlyUnlockedSkills: [],
        });
      }
      if (attempt.status !== "in_progress") {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗狀態異常");
      }

      //============= 取得五題正式作答紀錄 =============
      const questionResult = await client.query(
        `SELECT ordinal,
        answer_mode_snapshot AS "answerMode",
        choices_snapshot AS "choices",
        correct_choices_snapshot AS "correctChoices",
        selected_choices AS "selectedChoices",
        answered_at AS "answeredAt"
        FROM quiz_attempt_questions
        WHERE attempt_id = $1
        ORDER BY ordinal ASC
        FOR UPDATE`,
        [attemptId],
      );
      const questions = questionResult.rows;
      if (questions.length !== attempt.totalCount) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗題目數量異常");
      }

      //============= 建立 for...of 迴圈驗證實際題目資料 =============
      let expectedOrdinal = 1;
      let correctCount = 0;
      for (const question of questions) {
        if (
          question.ordinal !== expectedOrdinal ||
          question.answerMode !== "single" ||
          !Array.isArray(question.choices) ||
          (question.choices.length < 3 || question.choices.length > 5) ||
          !Array.isArray(question.correctChoices) ||
          question.correctChoices.length !== 1 ||
          !Number.isInteger(question.correctChoices[0]) || question.correctChoices[0] < 0 || question.correctChoices[0] >= question.choices.length
        ) {
          throw new HttpError(500, "INTERNAL_ERROR", "測驗題目資料異常");
        }

        //============= 驗證五題作答完整性 =============
        if (question.answeredAt === null) {
          if (
            !Array.isArray(question.selectedChoices) ||
            question.selectedChoices.length !== 0
          ) {
            throw new HttpError(500, "INTERNAL_ERROR", "測驗題目資料異常");
          }
          throw new HttpError(
            409,
            "ATTEMPT_INCOMPLETE",
            "尚未完成全部題目作答",
          );
        }

        //============ 驗證使用者答案資料格式 =============
        if (
          !(question.answeredAt instanceof Date) ||
          !Number.isFinite(question.answeredAt.getTime()) ||
          !Array.isArray(question.selectedChoices) ||
          question.selectedChoices.length !== 1 ||
          !Number.isInteger(question.selectedChoices[0]) || question.selectedChoices[0] < 0 || question.selectedChoices[0] >= question.choices.length
        ) {
          throw new HttpError(500, "INTERNAL_ERROR", "測驗題目資料異常");
        }

        //============ 取得使用者答案與正確答案，正式成績計算=============
        const selectedChoice = question.selectedChoices[0];
        const correctChoice = question.correctChoices[0];
        if (selectedChoice === correctChoice) {
          correctCount++;
        }
        expectedOrdinal++;
      }
      const passed = correctCount * 100 >= attempt.totalCount * 80;

      //============ 建立UPDATE正式成績SQL =============
      const updateResult = await client.query(
        `UPDATE quiz_attempts
        SET status = 'completed',
        correct_count = $1,
        passed = $2,
        completed_at = NOW()
        WHERE id = $3
        AND user_id = $4
        AND status = 'in_progress'
        RETURNING id AS "attemptId",
        skill_id AS "skillId",
        status,
        total_questions AS "totalCount",
        correct_count AS "correctCount",
        passed,
        completed_at AS "completedAt"`,
        [correctCount, passed, attemptId, userId],
      );

      //============ 驗證資料更新結果 =============

      const completedAttempt = updateResult.rows[0];
      if (updateResult.rowCount !== 1 || !completedAttempt) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗成績更新失敗");
      }
      let newlyUnlockedSkills = [];
      let xpEventId;
      if (passed) {
        const completion = await recordSkillCompletion(client, {
          userId,
          skillId: completedAttempt.skillId,
          attemptId: completedAttempt.attemptId,
        });
        if (completion.newlyCompleted) {
          newlyUnlockedSkills = await readNewlyUnlockedSkills(client, {
            userId,
            skillId: completedAttempt.skillId,
          });
          const event = await enqueueSkillFirstPassXpEvent(client, {
            userId,
            skillId: completedAttempt.skillId,
            attemptId: completedAttempt.attemptId,
          });
          xpEventId = event.eventId;
        }
      }

      await client.query("COMMIT");
      transactionStarted = false;
      client.release();
      client = undefined;

      if (xpEventId) {
        try {
          const [result] = await runXpOutboxBatch(pool, xpEventId);
          if (result?.status === "failure_report_error") {
            console.error("Immediate quiz XP failure could not be recorded:", result.errorCode);
          }
        } catch (error) {
          console.error("Immediate quiz XP claim failed:", error?.code ?? "UNKNOWN");
        }
      }

      return sendSuccess(response, {
        attemptId: completedAttempt.attemptId,
        skillId: completedAttempt.skillId,
        status: completedAttempt.status,
        totalCount: completedAttempt.totalCount,
        correctCount: completedAttempt.correctCount,
        passingScore: 80,
        passed: completedAttempt.passed,
        completedAt: completedAttempt.completedAt,
        newlyUnlockedSkills,
      });
    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
          transactionStarted = false;
        } catch (rollbackError) {
          console.error("Quiz transaction rollback failed:", rollbackError);
          discardClient = true;
        }
      } else if (client) {
        discardClient = true;
      }
      next(error);
    } finally {
      client?.release(discardClient);
    }
  },
);

// ===========================================================================
// 5. 正式結果查詢API

quizzesRouter.get(
  "/quizzes/attempts/:attemptId/result",
  requireMember,
  async (request, response, next) => {
    try {
      const attemptId = request.params.attemptId;
      const userId = request.member.id;
      const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidPattern.test(attemptId)) {
        throw validationError({
          attemptId: "attemptId 格式錯誤",
        });
      }

      const attemptResult = await pool.query(
        `SELECT id AS "attemptId",
        skill_id AS "skillId",
        skill_title_snapshot AS "skillTitle",
        catalog_version AS "catalogVersion",
        status,
        total_questions AS "totalCount",
        correct_count AS "correctCount",
        passed,
        completed_at AS "completedAt"
        FROM quiz_attempts
        WHERE id = $1
        AND user_id = $2`,
        [attemptId, userId],
      );
      const attempt = attemptResult.rows[0];
      if (!attempt || attemptResult.rowCount !== 1) {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到測驗紀錄");
      }
      if (attempt.status === "cancelled") {
        throw new HttpError(404, "ATTEMPT_NOT_FOUND", "找不到測驗紀錄");
      }
      if (attempt.status !== "completed") {
        throw new HttpError(409, "ATTEMPT_NOT_COMPLETED", "測驗尚未完成");
      }
      if (
        attempt.totalCount !== 5 ||
        !Number.isInteger(attempt.correctCount) ||
        attempt.correctCount < 0 ||
        attempt.correctCount > attempt.totalCount ||
        typeof attempt.passed !== "boolean" ||
        attempt.passed !==
          attempt.correctCount * 100 >= attempt.totalCount * 80 ||
        !(attempt.completedAt instanceof Date) ||
        !Number.isFinite(attempt.completedAt.getTime())
      ) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗成績資料異常");
      }

      const questionsResult = await pool.query(
        `SELECT ordinal,
        prompt_snapshot AS "prompt",
        code_snippet_snapshot AS "codeSnippet",
        answer_mode_snapshot AS "answerMode",
        choices_snapshot AS "choices",
        selected_choices AS "selectedChoices",
        correct_choices_snapshot AS "correctChoices",
        explanation_snapshot AS "explanation",
        choice_explanations_snapshot AS "choiceExplanations",
        answered_at AS "answeredAt"
        FROM quiz_attempt_questions
        WHERE attempt_id = $1
        ORDER BY ordinal ASC`,
        [attemptId],
      );
      const questions = questionsResult.rows;
      if (
        !Array.isArray(questions) ||
        questions.length !== attempt.totalCount ||
        questionsResult.rowCount !== attempt.totalCount
      ) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗題目數量異常");
      }
      // 題目數量與迴圈 --> 題號、題目及選項 --> 使用者答案與正解 --> 解析及作答時間
      for (let index = 0; index < questions.length; index++) {
        const question = questions[index];
        if (
          question.ordinal !== index + 1 ||
          typeof question.prompt !== "string" ||
          question.prompt.trim() === "" ||
          question.answerMode !== "single" ||
          !Array.isArray(question.choices) ||
          (question.choices.length < 3 || question.choices.length > 5) ||
          !question.choices.every(
            (choice) => typeof choice === "string" && choice.trim() !== "",
          )
        ) {
          throw new HttpError(500, "INTERNAL_ERROR", "測驗題目資料異常");
        }
        if (
          !Array.isArray(question.selectedChoices) ||
          question.selectedChoices.length !== 1 ||
          !Array.isArray(question.correctChoices) ||
          question.correctChoices.length !== 1
        ) {
          throw new HttpError(500, "INTERNAL_ERROR", "測驗答案資料異常");
        }
        const selectedIndex = question.selectedChoices[0];
        const correctIndex = question.correctChoices[0];
        if (
          !Number.isInteger(selectedIndex) ||
          selectedIndex < 0 ||
          selectedIndex >= question.choices.length ||
          !Number.isInteger(correctIndex) ||
          correctIndex < 0 ||
          correctIndex >= question.choices.length
        ) {
          throw new HttpError(500, "INTERNAL_ERROR", "測驗答案索引異常");
        }
        if (
          typeof question.explanation !== "string" ||
          question.explanation.trim() === "" ||
          !Array.isArray(question.choiceExplanations) ||
          question.choices.length !== question.choiceExplanations.length ||
          !question.choiceExplanations.every(
            (explanation) =>
              typeof explanation === "string" && explanation.trim() !== "",
          ) ||
          !(question.answeredAt instanceof Date) ||
          !Number.isFinite(question.answeredAt.getTime())
        ) {
          throw new HttpError(500, "INTERNAL_ERROR", "測驗解析資料異常");
        }
      }

      const resultQuestions = questions.map((question) => {
        const selectedIndex = question.selectedChoices[0];
        const correctIndex = question.correctChoices[0];
        const isCorrect = selectedIndex === correctIndex;

        return {
          ordinal: question.ordinal,
          prompt: question.prompt,
          codeSnippet: question.codeSnippet ?? "",
          answerMode: question.answerMode,
          choices: question.choices,
          answer: {
            selectedChoices: question.selectedChoices,
            isCorrect: isCorrect,
          },
          correctChoices: question.correctChoices,
          explanation: question.explanation,
          choiceExplanations: question.choiceExplanations,
        };
      });

      const verifiedCorrectCount = resultQuestions.filter(
        (question) => question.answer.isCorrect,
      ).length;
      if (verifiedCorrectCount !== attempt.correctCount) {
        throw new HttpError(500, "INTERNAL_ERROR", "測驗成績與作答紀錄不一致");
      }

      const xp = await getQuizAttemptXpStatus(pool, {
        userId,
        attemptId,
      });
      const result = {
        attemptId: attempt.attemptId,
        skillId: attempt.skillId,
        skillTitle: attempt.skillTitle,
        catalogVersion: attempt.catalogVersion,
        status: attempt.status,
        totalCount: attempt.totalCount,
        correctCount: attempt.correctCount,
        passingScore: 80,
        passed: attempt.passed,
        completedAt: attempt.completedAt,
        xpStatus: xp.xpStatus,
        xpAmount: xp.xpAmount,
        questions: resultQuestions,
      };
      return sendSuccess(response, result);
    } catch (error) {
      next(error);
    }
  },
);
