import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { learningConcepts, reviewedConceptCorrections } from '../src/data/learning-content.js';
import { buildTutorial, isTutorialReady, tutorialSkillCount } from '../src/data/tutorials.js';

const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const curriculumSql = await readFile(path.join(backendDirectory, 'migrations/013_skill_map_curriculum.sql'), 'utf8');
const skillPattern = /\(\s*'([HCJRG]\d{2})',\s*'([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'([^']*)',\s*'([\s\S]*?)'::jsonb,\s*-?\d+,\s*-?\d+,\s*\d+,\s*\d+,\s*'([^']+)',\s*'([^']*)',\s*true\s*\)/gu;
const skills = [...curriculumSql.matchAll(skillPattern)].map((match) => ({
  skillId: match[1],
  categoryId: match[2],
  category: { html: 'HTML', css: 'CSS', javascript: 'JavaScript', react: 'React', git: 'Git' }[match[2]],
  title: match[4],
  description: match[5],
  learningItems: JSON.parse(match[6]),
  nodeType: match[7],
  topic: match[8],
}));

test('course lessons cover each active node in the existing catalog order', () => {
  assert.equal(skills.length, 132);
  assert.equal(learningConcepts.size, 132);
  assert.equal(tutorialSkillCount, 132);

  const skillsByCategory = new Map();
  for (const skill of skills) {
    const category = skillsByCategory.get(skill.categoryId) ?? [];
    category.push(skill);
    skillsByCategory.set(skill.categoryId, category);
  }

  let tutorialCount = 0;
  for (const category of skillsByCategory.values()) {
    category.forEach((skill, index) => {
      const tutorial = buildTutorial(skill, {
        previousTitle: category[index - 1]?.title ?? null,
        nextTitle: category[index + 1]?.title ?? null,
      });
      assert.ok(isTutorialReady(tutorial), `${skill.skillId} has a complete lesson`);
      assert.equal(tutorial.skillId, skill.skillId);
      assert.ok(tutorial.lessons[0].includes(learningConcepts.get(skill.skillId)));
      assert.ok(tutorial.keyTerms.length >= 2, `${skill.skillId} has English/Chinese terms`);
      assert.ok(tutorial.keyTerms.every((term) => term.english.trim() && term.chinese.trim()));
      assert.ok(tutorial.codeExample.trim());
      if (index > 0) assert.ok(tutorial.lessons[1].includes(category[index - 1].title));
      if (index < category.length - 1) assert.ok(tutorial.lessons[1].includes(category[index + 1].title));
      tutorialCount += 1;
    });
  }
  assert.equal(tutorialCount, 132);
});

test('lesson concepts correct the identified beginner-facing inaccuracies', () => {
  assert.match(learningConcepts.get('H05'), /void elements/u);
  assert.match(learningConcepts.get('C08'), /不等同裝置實體像素/u);
  assert.match(learningConcepts.get('J03'), /String、Number、Boolean 是對應的內建建構函式/u);
  assert.match(learningConcepts.get('J07'), /回傳其中一個運算元/u);
  assert.equal(reviewedConceptCorrections.length, 8);
});
