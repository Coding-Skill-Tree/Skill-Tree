import { Router } from 'express';
import { pool } from '../db/pool.js';
import { sendSuccess } from '../lib/api-response.js';
import { readActiveCatalogVersion } from '../services/progress-service.js';
import { requireMember } from '../middleware/require-member.js';
import { HttpError, validationError } from '../lib/http-error.js';
import {
  C_QUIZ_QUESTION_FILTER,
  getQuizAvailability,
  QUIZ_REQUIRED_QUESTION_COUNT,
} from '../services/question-bank.js';
import { XP_BY_NODE_TYPE } from '../lib/xp-rewards.js';
import { buildTutorial } from '../data/tutorials.js';

export const skillsRouter = Router();

skillsRouter.get('/skills/:skillId/quiz-availability', requireMember, async (request, response, next) => {
  const { skillId } = request.params;
  if (!skillId || skillId.length > 80 || skillId !== skillId.trim()) {
    return next(validationError({ skillId: '技能 ID 必須是 1 到 80 個字元，且不可包含前後空白' }));
  }
  try {
    const availability = await getQuizAvailability(pool, {
      userId: request.member.id,
      skillId,
    });
    if (availability.reason === 'SKILL_NOT_FOUND') {
      return next(new HttpError(404, 'SKILL_NOT_FOUND', '技能不存在或已停用'));
    }
    return sendSuccess(response, availability);
  } catch (error) {
    return next(error);
  }
});

skillsRouter.get('/skills', async (_request, response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const catalogVersion = await readActiveCatalogVersion(client);
    const categories = await client.query(
      `SELECT c.id, c.name, c.description, c.goal, c.intro,
              c.intro_objectives AS "introObjectives",
              c.sort_order AS "sortOrder"
       FROM skill_categories c
       WHERE c.active = true
       ORDER BY c.sort_order, c.name`,
    );
    const units = await client.query(
      `SELECT u.category_id AS "categoryId", u.id, u.title,
              u.sort_order AS "sortOrder"
       FROM skill_units u
       JOIN skill_categories c ON c.id = u.category_id
       WHERE c.active = true
       ORDER BY c.sort_order, u.sort_order, u.title`,
    );
    const skills = await client.query(
      `SELECT s.id AS "skillId", s.category_id AS "categoryId",
              s.unit_id AS "unitId", c.name AS category,
              s.title, s.description, s.learning_items AS "learningItems",
              s.topic,
              s.node_type AS "nodeType",
              COALESCE(question_bank.count, 0) AS "availableQuestionCount",
              s.position_x AS "positionX", s.position_y AS "positionY",
              s.catalog_version AS "catalogVersion", s.sort_order AS "sortOrder",
              COALESCE(
                jsonb_agg(sp.prerequisite_skill_id ORDER BY prerequisite.sort_order, prerequisite.title)
                  FILTER (WHERE sp.prerequisite_skill_id IS NOT NULL),
                '[]'::jsonb
              ) AS "prerequisiteSkillIds"
       FROM skills s
       JOIN skill_categories c ON c.id = s.category_id
       LEFT JOIN skill_prerequisites sp ON sp.skill_id = s.id
       LEFT JOIN skills prerequisite ON prerequisite.id = sp.prerequisite_skill_id
       LEFT JOIN LATERAL (
         SELECT count(*)::int AS count
         FROM questions q
         WHERE q.skill_id = s.id AND ${C_QUIZ_QUESTION_FILTER}
       ) question_bank ON true
       WHERE s.active = true AND c.active = true
       GROUP BY s.id, c.id, c.name, question_bank.count
       ORDER BY c.sort_order, s.sort_order, s.title`,
    );
    await client.query('COMMIT');
    const unitsByCategory = new Map();
    for (const unit of units.rows) {
      const categoryUnits = unitsByCategory.get(unit.categoryId) ?? [];
      categoryUnits.push({
        id: unit.id,
        title: unit.title,
        sortOrder: unit.sortOrder,
      });
      unitsByCategory.set(unit.categoryId, categoryUnits);
    }
    const categoriesWithUnits = categories.rows.map((category) => ({
      ...category,
      units: unitsByCategory.get(category.id) ?? [],
    }));
    const titlesByCategory = new Map();
    for (const skill of skills.rows) {
      const categorySkills = titlesByCategory.get(skill.categoryId) ?? [];
      categorySkills.push(skill);
      titlesByCategory.set(skill.categoryId, categorySkills);
    }

    const tutorialBySkillId = new Map();
    for (const categorySkills of titlesByCategory.values()) {
      categorySkills.forEach((skill, index) => {
        const tutorial = buildTutorial(skill, {
          previousTitle: categorySkills[index - 1]?.title ?? null,
          nextTitle: categorySkills[index + 1]?.title ?? null,
        });
        tutorialBySkillId.set(skill.skillId, tutorial);
      });
    }

    sendSuccess(response, {
      catalogVersion,
      categories: categoriesWithUnits,
      skills: skills.rows.map(({ positionX, positionY, ...skill }) => ({
        ...skill,
        firstPassXp: XP_BY_NODE_TYPE[skill.nodeType] ?? 0,
        requiredQuestionCount: QUIZ_REQUIRED_QUESTION_COUNT,
        tutorial: tutorialBySkillId.get(skill.skillId),
        position: { x: positionX, y: positionY },
      })),
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});
