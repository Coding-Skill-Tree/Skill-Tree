import { Router } from 'express';
import { pool } from '../db/pool.js';
import { sendSuccess } from '../lib/api-response.js';
import { readActiveCatalogVersion } from '../services/progress-service.js';

export const skillsRouter = Router();

skillsRouter.get('/skills', async (_request, response, next) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const catalogVersion = await readActiveCatalogVersion(client);
    const categories = await client.query(
      `SELECT c.id, c.name, c.sort_order AS "sortOrder",
              c.description, c.goal, c.intro,
              c.intro_objectives AS "introObjectives"
       FROM skill_categories c
       WHERE c.active = true
       ORDER BY c.sort_order, c.name`,
    );
    const skills = await client.query(
      `SELECT s.id AS "skillId", s.category_id AS "categoryId", c.name AS category,
              s.title, s.description, s.learning_items AS "learningItems",
              s.unit_id AS "unitId", unit.title AS "unitTitle",
              unit.sort_order AS "unitSortOrder", s.node_type AS type, s.topic,
              s.position_x AS "positionX", s.position_y AS "positionY",
              s.catalog_version AS "catalogVersion", s.sort_order AS "sortOrder",
              COALESCE(
                jsonb_agg(sp.prerequisite_skill_id ORDER BY prerequisite.sort_order, prerequisite.title)
                  FILTER (WHERE sp.prerequisite_skill_id IS NOT NULL),
                '[]'::jsonb
              ) AS "prerequisiteSkillIds"
       FROM skills s
       JOIN skill_categories c ON c.id = s.category_id
       JOIN skill_units unit ON unit.category_id = s.category_id AND unit.id = s.unit_id
       LEFT JOIN skill_prerequisites sp ON sp.skill_id = s.id
       LEFT JOIN skills prerequisite ON prerequisite.id = sp.prerequisite_skill_id
       WHERE s.active = true AND c.active = true
       GROUP BY s.id, c.id, c.name, unit.id, unit.title, unit.sort_order
       ORDER BY c.sort_order, unit.sort_order, s.sort_order, s.title`,
    );
    await client.query('COMMIT');

    const skillRecords = skills.rows.map(({ positionX, positionY, ...skill }) => ({
      ...skill,
      position: { x: positionX, y: positionY },
    }));
    const tracksById = new Map(
      categories.rows.map((category) => [category.id, { ...category, units: [] }]),
    );

    for (const skill of skillRecords) {
      const track = tracksById.get(skill.categoryId);
      if (!track) continue;
      let unit = track.units.find((item) => item.id === skill.unitId);
      if (!unit) {
        unit = {
          id: skill.unitId,
          title: skill.unitTitle,
          sortOrder: skill.unitSortOrder,
          nodes: [],
        };
        track.units.push(unit);
      }
      unit.nodes.push({
        id: skill.skillId,
        title: skill.title,
        description: skill.description,
        type: skill.type,
        topic: skill.topic,
        position: skill.position,
        sortOrder: skill.sortOrder,
        prerequisite: skill.prerequisiteSkillIds[0] ?? null,
        prerequisiteSkillIds: skill.prerequisiteSkillIds,
      });
    }

    sendSuccess(response, {
      catalogVersion,
      categories: categories.rows,
      skills: skillRecords,
      tracks: [...tracksById.values()],
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});
