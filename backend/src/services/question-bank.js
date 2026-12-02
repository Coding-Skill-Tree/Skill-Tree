export async function listPublishedQuestionsForSkill(database, skillId) {
  const result = await database.query(
    `SELECT q.id::text AS id, q.skill_id AS "skillId", q.prompt, q.choices,
            q.answer_mode AS "answerMode", q.correct_choices AS "correctChoices",
            q.choice_explanations AS "choiceExplanations", q.explanation,
            q.difficulty
     FROM questions q
     JOIN skills s ON s.id = q.skill_id
     JOIN skill_categories c ON c.id = s.category_id
     WHERE q.skill_id = $1 AND q.active = true AND q.status = 'published'
       AND q.deleted_at IS NULL AND q.is_demo = false
       AND s.active = true AND c.active = true
     ORDER BY q.id`,
    [skillId],
  );
  return result.rows;
}

export async function getPublishedQuestionCoverage(database, minimumPerSkill = 5, cQuizMinimum = 5) {
  const result = await database.query(
    `SELECT s.id AS "skillId", s.title,
            count(q.id)::int AS "publishedQuestionCount",
            (count(q.id) FILTER (
              WHERE q.answer_mode = 'single'
                AND jsonb_typeof(q.choices) = 'array'
                AND jsonb_array_length(q.choices) = 3
                AND jsonb_typeof(q.correct_choices) = 'array'
                AND jsonb_array_length(q.correct_choices) = 1
                AND jsonb_typeof(q.choice_explanations) = 'array'
                AND jsonb_array_length(q.choice_explanations) = 3
                AND btrim(q.explanation) <> ''
                AND NOT EXISTS (
                  SELECT 1 FROM jsonb_array_elements(q.choices) AS item(value)
                  WHERE jsonb_typeof(item.value) <> 'string' OR btrim(item.value #>> '{}') = ''
                )
                AND NOT EXISTS (
                  SELECT 1 FROM jsonb_array_elements(q.choice_explanations) AS item(value)
                  WHERE jsonb_typeof(item.value) <> 'string' OR btrim(item.value #>> '{}') = ''
                )
            ))::int AS "cQuizEligibleQuestionCount"
     FROM skills s
     JOIN skill_categories c ON c.id = s.category_id AND c.active = true
     LEFT JOIN questions q ON q.skill_id = s.id
       AND q.active = true AND q.status = 'published'
       AND q.deleted_at IS NULL AND q.is_demo = false
     WHERE s.active = true
     GROUP BY s.id, s.title, c.sort_order, s.sort_order
     ORDER BY c.sort_order, s.sort_order, s.title`,
  );
  const skills = result.rows.map((row) => ({
    ...row,
    meetsMinimum: row.publishedQuestionCount >= minimumPerSkill,
    meetsCQuizMinimum: row.cQuizEligibleQuestionCount >= cQuizMinimum,
  }));
  return {
    minimumPerSkill,
    cQuizMinimum,
    activeSkillCount: skills.length,
    skills,
    ready: skills.length > 0 && skills.every((skill) => skill.meetsMinimum),
  };
}
