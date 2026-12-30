import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAdmin, requireQuestionWriter } from '../middleware/require-admin.js';
import { HttpError, validationError } from '../lib/http-error.js';
import { sendSuccess } from '../lib/api-response.js';

export const adminQuestionsRouter = Router();
adminQuestionsRouter.use(requireAdmin);

const MAX_BIGINT = 9223372036854775807n;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MIN_CHOICES = 2;
const MAX_CHOICES = 10;
const DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced']);
const STATUSES = new Set(['draft', 'published']);
const difficultyAliases = new Map([
  ['初級', 'beginner'], ['中級', 'intermediate'], ['進階', 'advanced'],
  ['beginner', 'beginner'], ['intermediate', 'intermediate'], ['advanced', 'advanced'],
]);
const statusAliases = new Map([
  ['草稿', 'draft'], ['已發布', 'published'], ['draft', 'draft'], ['published', 'published'],
]);

function questionNotFound() {
  return new HttpError(404, 'QUESTION_NOT_FOUND', '找不到這道題目');
}

function questionConflict() {
  return new HttpError(409, 'QUESTION_CONFLICT', '此技能節點已經有相同題目');
}

function parseQuestionId(value) {
  if (typeof value !== 'string' || !/^[1-9][0-9]*$/u.test(value)) throw questionNotFound();
  try {
    if (BigInt(value) > MAX_BIGINT) throw questionNotFound();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw questionNotFound();
  }
  return value;
}

function parseListQuery(query) {
  const fields = {};
  const keyword = typeof query.keyword === 'string' ? query.keyword.trim() : '';
  const categoryId = typeof query.categoryId === 'string' ? query.categoryId.trim() : '';
  const statusValue = typeof query.status === 'string' ? query.status.trim() : '';
  const sortOrderValue = typeof query.sortOrder === 'string' ? query.sortOrder.trim().toLowerCase() : 'desc';
  const rawPage = query.page === undefined ? '1' : String(query.page);
  const rawPageSize = query.pageSize === undefined ? String(DEFAULT_PAGE_SIZE) : String(query.pageSize);

  if (query.keyword !== undefined && typeof query.keyword !== 'string') fields.keyword = '關鍵字格式錯誤';
  if (Array.from(keyword).length > 100) fields.keyword = '關鍵字最多 100 個字';
  if (query.categoryId !== undefined && (typeof query.categoryId !== 'string' || categoryId.length > 64)) fields.categoryId = '技能分類格式錯誤';
  if (query.status !== undefined && (typeof query.status !== 'string' || (statusValue && !STATUSES.has(statusValue)))) fields.status = '狀態格式錯誤';
  if (query.sortOrder !== undefined && (typeof query.sortOrder !== 'string' || !['asc', 'desc'].includes(sortOrderValue))) fields.sortOrder = '排序方向格式錯誤';
  if (!/^\d+$/u.test(rawPage) || !Number.isSafeInteger(Number(rawPage)) || Number(rawPage) < 1) fields.page = '頁碼必須是正整數';
  if (!/^\d+$/u.test(rawPageSize) || !Number.isSafeInteger(Number(rawPageSize)) || Number(rawPageSize) < 1 || Number(rawPageSize) > MAX_PAGE_SIZE) {
    fields.pageSize = `每頁筆數須介於 1 到 ${MAX_PAGE_SIZE}`;
  }
  if (Object.keys(fields).length) throw validationError(fields);

  return { keyword, categoryId, status: statusValue, sortOrder: sortOrderValue, page: Number(rawPage), pageSize: Number(rawPageSize) };
}

function parseQuestionBody(body) {
  const fields = {};
  const skillId = typeof body?.skillId === 'string' ? body.skillId.trim() : '';
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
  const codeSnippet = typeof body?.codeSnippet === 'string' ? body.codeSnippet.trim() : '';
  const explanation = typeof body?.explanation === 'string' ? body.explanation.trim() : '';
  const choices = Array.isArray(body?.choices) ? body.choices.map((choice) => typeof choice === 'string' ? choice.trim() : '') : [];
  const choiceExplanations = Array.isArray(body?.choiceExplanations)
    ? body.choiceExplanations.map((value) => typeof value === 'string' ? value.trim() : '')
    : [];
  const hasCorrectChoices = body?.correctChoices !== undefined;
  const correctChoices = Array.isArray(body?.correctChoices)
    ? body.correctChoices
    : Number.isInteger(body?.correctChoice) ? [body.correctChoice] : [];
  const answerMode = body?.answerMode === undefined ? (correctChoices.length > 1 ? 'multiple' : 'single') : body.answerMode;
  const difficulty = difficultyAliases.get(typeof body?.difficulty === 'string' ? body.difficulty.trim() : '') || '';
  const status = statusAliases.get(typeof body?.status === 'string' ? body.status.trim() : '') || '';

  if (!skillId || skillId.length > 80) fields.skillId = '請選擇有效的技能節點';
  if (!prompt || Array.from(prompt).length > 500) fields.prompt = '題目敘述必填，最多 500 個字';
  if (Array.from(codeSnippet).length > 8000) fields.codeSnippet = '程式碼範例最多 8000 個字';
  if (choices.length < MIN_CHOICES || choices.length > MAX_CHOICES || choices.some((choice) => !choice || Array.from(choice).length > 180)) {
    fields.choices = `請填寫 ${MIN_CHOICES} 到 ${MAX_CHOICES} 個選項，每個選項最多 180 個字`;
  }
  if (choiceExplanations.length !== choices.length || choiceExplanations.some((value) => !value || Array.from(value).length > 1200)) {
    fields.choiceExplanations = '請為每個選項填寫解析，每則最多 1200 個字';
  }
  if (!['single', 'multiple'].includes(answerMode)) fields.answerMode = '請選擇單選或多選';
  if ((hasCorrectChoices && !Array.isArray(body.correctChoices))
      || correctChoices.some((index) => !Number.isInteger(index) || index < 0 || index >= choices.length)
      || new Set(correctChoices).size !== correctChoices.length
      || (answerMode === 'single' && correctChoices.length !== 1)
      || (answerMode === 'multiple' && correctChoices.length < 2)) {
    fields.correctChoices = answerMode === 'multiple' ? '多選題至少要標記兩個正確選項' : '單選題請標記一個正確選項';
  }
  if (!explanation || Array.from(explanation).length > 1200) fields.explanation = '答案解析必填，最多 1200 個字';
  if (!difficulty || !DIFFICULTIES.has(difficulty)) fields.difficulty = '請選擇有效的題目難度';
  if (!status || !STATUSES.has(status)) fields.status = '請選擇有效的題目狀態';
  if (status === 'published' && (answerMode !== 'single' || choices.length !== 3)) {
    fields.status = '已發布題目必須是三選一單選，並設定 3 個選項；其他題型請先儲存為草稿。';
  }
  if (Object.keys(fields).length) throw validationError(fields);

  return { skillId, prompt, codeSnippet, choices, choiceExplanations, answerMode, correctChoices, explanation, difficulty, status };
}

function toQuestion(row) {
  return {
    id: row.id,
    skillId: row.skillId,
    skillTitle: row.skillTitle,
    categoryId: row.categoryId,
    category: row.category,
    questionType: row.questionType ?? null,
    progressionLevel: row.progressionLevel ?? null,
    prompt: row.prompt,
    codeSnippet: row.codeSnippet ?? '',
    choices: row.choices,
    answerMode: row.answerMode,
    correctChoices: row.correctChoices,
    choiceExplanations: row.choiceExplanations,
    correctChoice: row.answerMode === 'single' ? row.correctChoice : null,
    explanation: row.explanation,
    difficulty: row.difficulty,
    status: row.status,
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

async function readQuestion(database, questionId) {
  const result = await database.query(
    `SELECT q.id::text AS id, q.skill_id AS "skillId", s.title AS "skillTitle",
            c.id AS "categoryId", c.name AS category, q.prompt, q.code_snippet AS "codeSnippet", q.choices,
            q.question_type AS "questionType", q.progression_level AS "progressionLevel",
            q.correct_choice AS "correctChoice", q.answer_mode AS "answerMode",
            q.correct_choices AS "correctChoices", q.choice_explanations AS "choiceExplanations",
            q.explanation, q.difficulty, q.status,
            q.created_at AS "createdAt", q.updated_at AS "updatedAt"
     FROM questions q
     JOIN skills s ON s.id = q.skill_id
     JOIN skill_categories c ON c.id = s.category_id
     WHERE q.id = $1 AND q.deleted_at IS NULL`,
    [questionId],
  );
  if (!result.rows[0]) throw questionNotFound();
  return toQuestion(result.rows[0]);
}

async function assertActiveSkill(database, skillId) {
  const result = await database.query(
    `SELECT s.id FROM skills s
     JOIN skill_categories c ON c.id = s.category_id
     WHERE s.id = $1 AND s.active = true AND c.active = true`,
    [skillId],
  );
  if (!result.rows[0]) throw validationError({ skillId: '找不到可使用的技能節點' });
}

function auditQuestion(database, adminId, action, questionId, metadata = {}) {
  return database.query(
    `INSERT INTO admin_audit_log(admin_id, action, target_type, target_id, metadata)
     VALUES ($1, $2, 'question', $3, $4::jsonb)`,
    [adminId, action, questionId, JSON.stringify(metadata)],
  );
}

adminQuestionsRouter.get('/summary', async (_request, response, next) => {
  try {
    const [totals, categories, recent] = await Promise.all([
      pool.query(
        `SELECT count(*)::int AS total,
                count(*) FILTER (WHERE status = 'published')::int AS "publishedCount",
                count(*) FILTER (WHERE status = 'draft')::int AS "draftCount"
         FROM questions WHERE deleted_at IS NULL`,
      ),
      pool.query(
        `SELECT c.id AS "categoryId", c.name AS category, count(q.id)::int AS count
         FROM skill_categories c
         LEFT JOIN skills s ON s.category_id = c.id AND s.active = true
         LEFT JOIN questions q ON q.skill_id = s.id AND q.deleted_at IS NULL
         WHERE c.active = true
         GROUP BY c.id, c.name, c.sort_order
         ORDER BY c.sort_order, c.name`,
      ),
      pool.query(
        `SELECT q.id::text AS id, q.prompt, q.status, q.updated_at AS "updatedAt",
                c.name AS category
         FROM questions q
         JOIN skills s ON s.id = q.skill_id
         JOIN skill_categories c ON c.id = s.category_id
         WHERE q.deleted_at IS NULL
         ORDER BY q.created_at DESC, q.id DESC
         LIMIT 5`,
      ),
    ]);

    sendSuccess(response, {
        ...totals.rows[0],
        categories: categories.rows,
        recent: recent.rows.map((row) => ({ ...row, updatedAt: new Date(row.updatedAt).toISOString() })),
    });
  } catch (error) {
    next(error);
  }
});

adminQuestionsRouter.get('/options', async (_request, response, next) => {
  try {
    const result = await pool.query(
      `SELECT c.id AS "categoryId", c.name AS category, c.sort_order AS "categoryOrder",
              s.id AS "skillId", s.title AS "skillTitle", s.sort_order AS "skillOrder"
       FROM skill_categories c
       LEFT JOIN skills s ON s.category_id = c.id AND s.active = true
       WHERE c.active = true
       ORDER BY c.sort_order, s.sort_order, s.title`,
    );
    const categories = new Map();
    const skills = [];
    for (const row of result.rows) {
      if (!categories.has(row.categoryId)) {
        categories.set(row.categoryId, { id: row.categoryId, name: row.category });
      }
      if (row.skillId) {
        skills.push({ id: row.skillId, skillId: row.skillId, title: row.skillTitle, categoryId: row.categoryId, category: row.category });
      }
    }
    sendSuccess(response, { categories: [...categories.values()], skills });
  } catch (error) {
    next(error);
  }
});

adminQuestionsRouter.get('/', async (request, response, next) => {
  const client = await pool.connect();
  try {
    const { keyword, categoryId, status, sortOrder, page, pageSize } = parseListQuery(request.query);
    const offset = (BigInt(page) - 1n) * BigInt(pageSize);
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const where = `q.deleted_at IS NULL
       AND ($1 = '' OR strpos(lower(q.prompt), lower($1)) > 0 OR strpos(q.id::text, $1) > 0)
       AND ($2 = '' OR c.id = $2)
       AND ($3 = '' OR q.status = $3)`;
    const countResult = await client.query(
      `SELECT count(*)::int AS total
       FROM questions q JOIN skills s ON s.id = q.skill_id
       JOIN skill_categories c ON c.id = s.category_id
       WHERE ${where}`,
      [keyword, categoryId, status],
    );
    const total = countResult.rows[0].total;
    const itemsResult = await client.query(
      `SELECT q.id::text AS id, q.skill_id AS "skillId", s.title AS "skillTitle",
              c.id AS "categoryId", c.name AS category, q.prompt,
              q.question_type AS "questionType", q.progression_level AS "progressionLevel", q.status,
              q.difficulty, q.updated_at AS "updatedAt"
       FROM questions q JOIN skills s ON s.id = q.skill_id
       JOIN skill_categories c ON c.id = s.category_id
       WHERE ${where}
       ORDER BY q.id ${sortOrder.toUpperCase()}, q.updated_at DESC
       LIMIT $4 OFFSET $5`,
      [keyword, categoryId, status, pageSize, offset.toString()],
    );
    await client.query('COMMIT');
    sendSuccess(response, {
      items: itemsResult.rows.map((row) => ({
        ...row,
        updatedAt: new Date(row.updatedAt).toISOString(),
      })),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});

adminQuestionsRouter.get('/:id', async (request, response, next) => {
  try {
    const question = await readQuestion(pool, parseQuestionId(request.params.id));
    sendSuccess(response, question);
  } catch (error) {
    next(error);
  }
});

adminQuestionsRouter.post('/', requireQuestionWriter, async (request, response, next) => {
  const question = parseQuestionBody(request.body);
  const client = await pool.connect();
  try {
    if (request.admin.role === 'writer' && question.status !== 'draft') {
      throw new HttpError(403, 'ADMIN_QUESTION_STATUS_REQUIRED', '作家只能建立草稿，題目狀態需由管理員設定');
    }
    await client.query('BEGIN');
    await assertActiveSkill(client, question.skillId);
    const inserted = await client.query(
      `INSERT INTO questions(skill_id, prompt, code_snippet, choices, correct_choice, answer_mode,
                             correct_choices, choice_explanations, explanation, active, is_demo, difficulty, status)
       VALUES ($1, $2, NULLIF($3, ''), $4::jsonb, $5, $6, $7::jsonb, $8::jsonb, $9, $10, false, $11, $12)
       RETURNING id::text AS id`,
      [question.skillId, question.prompt, question.codeSnippet, JSON.stringify(question.choices), question.correctChoices[0],
        question.answerMode, JSON.stringify(question.correctChoices), JSON.stringify(question.choiceExplanations),
        question.explanation, question.status === 'published', question.difficulty, question.status],
    );
    const questionId = inserted.rows[0].id;
    await auditQuestion(client, request.admin.id, 'question.create', questionId, { status: question.status });
    const created = await readQuestion(client, questionId);
    await client.query('COMMIT');
    sendSuccess(response, created, 201);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error.code === '23505' ? questionConflict() : error);
  } finally {
    client.release();
  }
});

adminQuestionsRouter.put('/:id', requireQuestionWriter, async (request, response, next) => {
  const questionId = parseQuestionId(request.params.id);
  const question = parseQuestionBody(request.body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query(
      'SELECT id, status FROM questions WHERE id = $1 AND deleted_at IS NULL FOR UPDATE',
      [questionId],
    );
    if (!existing.rows[0]) throw questionNotFound();
    if (request.admin.role === 'writer' && question.status !== existing.rows[0].status) {
      throw new HttpError(403, 'ADMIN_QUESTION_STATUS_REQUIRED', '作家可以編輯題目內容，題目狀態需由管理員修改');
    }
    await assertActiveSkill(client, question.skillId);
    await client.query(
      `UPDATE questions
       SET skill_id = $1, prompt = $2, code_snippet = NULLIF($3, ''), choices = $4::jsonb, correct_choice = $5,
           answer_mode = $6, correct_choices = $7::jsonb, choice_explanations = $8::jsonb,
           explanation = $9, active = $10, difficulty = $11, status = $12, updated_at = now()
       WHERE id = $13`,
      [question.skillId, question.prompt, question.codeSnippet, JSON.stringify(question.choices), question.correctChoices[0],
        question.answerMode, JSON.stringify(question.correctChoices), JSON.stringify(question.choiceExplanations),
        question.explanation, question.status === 'published', question.difficulty, question.status, questionId],
    );
    await auditQuestion(client, request.admin.id, 'question.update', questionId, { status: question.status });
    const updated = await readQuestion(client, questionId);
    await client.query('COMMIT');
    sendSuccess(response, updated);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error.code === '23505' ? questionConflict() : error);
  } finally {
    client.release();
  }
});

adminQuestionsRouter.delete('/:id', requireQuestionWriter, async (request, response, next) => {
  const questionId = parseQuestionId(request.params.id);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const removed = await client.query(
      `UPDATE questions SET active = false, deleted_at = now(), updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL RETURNING id::text AS id`,
      [questionId],
    );
    if (!removed.rows[0]) throw questionNotFound();
    await auditQuestion(client, request.admin.id, 'question.delete', questionId);
    await client.query('COMMIT');
    response.status(204).end();
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});
