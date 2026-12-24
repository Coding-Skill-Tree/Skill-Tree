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
  const nodeSpecificObservations = new Set();
  for (const category of skillsByCategory.values()) {
    category.forEach((skill, index) => {
      const tutorial = buildTutorial(skill, {
        previousTitle: category[index - 1]?.title ?? null,
        nextTitle: category[index + 1]?.title ?? null,
      });
      assert.ok(isTutorialReady(tutorial), `${skill.skillId} has a complete lesson`);
      assert.equal(tutorial.skillId, skill.skillId);
      const polishedConcept = learningConcepts.get(skill.skillId).replace(/；/gu, '，');
      assert.ok(tutorial.lessons[0].includes(polishedConcept));
      assert.equal(new Set(tutorial.lessons).size, tutorial.lessons.length, `${skill.skillId} lesson steps are distinct`);
      assert.ok(tutorial.keyTerms.length >= 2, `${skill.skillId} has English/Chinese terms`);
      assert.ok(tutorial.keyTerms.every((term) => term.english.trim() && term.chinese.trim()));
      assert.ok(tutorial.codeExample.trim());
      assert.ok(tutorial.codeLanguage.trim());
      assert.ok(tutorial.codeContext.trim());
      assert.ok(tutorial.codeWalkthrough.trim());
      assert.ok(tutorial.codeWalkthrough.includes(tutorial.expectedObservation));
      assert.doesNotMatch(tutorial.codeWalkthrough, /最後檢查 cascade、版面軸向和容器限制/u);
      assert.ok(tutorial.expectedObservation.trim());
      nodeSpecificObservations.add(tutorial.expectedObservation);
      assert.ok(tutorial.commonPitfall.trim());
      assert.ok(tutorial.guidedPractice.trim());
      assert.doesNotMatch([
        tutorial.description,
        tutorial.learningObjective,
        ...tutorial.lessons,
        ...tutorial.learningPoints,
        ...tutorial.keyTerms.flatMap((term) => [term.english, term.chinese, term.description]),
        tutorial.codeContext,
        tutorial.codeWalkthrough,
        tutorial.expectedObservation,
        tutorial.commonPitfall,
        tutorial.guidedPractice,
      ].join('\n'), /；/u, `${skill.skillId} teaching copy should use natural punctuation`);
      if (index > 0) assert.ok(tutorial.lessons[1].includes(category[index - 1].title));
      if (index < category.length - 1) assert.ok(tutorial.lessons[1].includes(category[index + 1].title));
      tutorialCount += 1;
    });
  }
  assert.equal(tutorialCount, 132);
  assert.equal(nodeSpecificObservations.size, 132);
});

test('lesson concepts correct the identified beginner-facing inaccuracies', () => {
  assert.match(learningConcepts.get('H05'), /void elements/u);
  assert.match(learningConcepts.get('C08'), /不等同裝置實體像素/u);
  assert.match(learningConcepts.get('J03'), /String、Number、Boolean 是對應的內建建構函式/u);
  assert.match(learningConcepts.get('J07'), /回傳其中一個運算元/u);
  assert.equal(reviewedConceptCorrections.length, 8);
});

test('code examples include data, execution context, and observable results for practice', () => {
  const lessonFor = (skillId) => buildTutorial({
    skillId,
    category: { H: 'HTML', C: 'CSS', J: 'JavaScript', R: 'React', G: 'Git' }[skillId[0]],
    title: skillId,
    topic: skillId,
  });

  const objectLesson = lessonFor('J21');
  assert.match(objectLesson.codeExample, /console\.log\(name, score\)/u);
  assert.match(objectLesson.expectedObservation, /小安 90/u);

  const arrayLesson = lessonFor('J22');
  assert.match(arrayLesson.codeExample, /const scores = \[55, 80, 95\]/u);
  assert.match(arrayLesson.codeExample, /console\.log\(passing\)/u);
  assert.match(arrayLesson.expectedObservation, /85, 100/u);

  const imageLesson = lessonFor('C26');
  assert.match(imageLesson.codeExample, /aspect-ratio: 16 \/ 9/u);
  assert.match(imageLesson.codeExample, /object-fit: cover/u);
  assert.match(imageLesson.codeContext, /hero-image class/u);

  const motionLesson = lessonFor('C27');
  assert.match(motionLesson.codeExample, /:focus-visible/u);
  assert.match(motionLesson.codeExample, /prefers-reduced-motion/u);
  assert.match(motionLesson.codeExample, /transform: none/u);

  const reactLesson = lessonFor('R15');
  assert.match(reactLesson.codeExample, /const tasks = \[/u);
  assert.match(reactLesson.codeExample, /useState\(""\)/u);
  assert.match(reactLesson.codeExample, /key=\{task\.id\}/u);
  assert.match(reactLesson.expectedObservation, /找不到符合的課程/u);

  const apiSearchLesson = lessonFor('R20');
  assert.match(apiSearchLesson.codeExample, /fetch\(`\/api\/courses\?q=/u);
  assert.match(apiSearchLesson.codeExample, /response\.ok/u);
  assert.match(apiSearchLesson.codeExample, /AbortController/u);
  assert.match(apiSearchLesson.expectedObservation, /空資料或錯誤狀態/u);

  const routingLesson = lessonFor('R28');
  assert.match(routingLesson.codeExample, /\/courses\/:courseId/u);
  assert.match(routingLesson.codeWalkthrough, /path 和對應的頁面元件/u);
  assert.match(routingLesson.guidedPractice, /\/favorites/u);
  assert.match(routingLesson.guidedPractice, /重新整理/u);

  const buildLesson = lessonFor('R27');
  assert.match(buildLesson.codeWalkthrough, /執行建置/u);
  assert.match(buildLesson.guidedPractice, /npm run build/u);

  const gitOriginLesson = lessonFor('G01');
  assert.match(gitOriginLesson.codeExample, /git remote -v/u);
  assert.match(gitOriginLesson.expectedObservation, /尚未設定遠端/u);

  const cascadeLesson = lessonFor('C04');
  assert.match(cascadeLesson.codeWalkthrough, /選擇器/u);
  assert.match(cascadeLesson.codeWalkthrough, /被覆寫的宣告/u);
  assert.doesNotMatch(cascadeLesson.codeWalkthrough, /版面軸向/u);

  const pagesLesson = lessonFor('G20');
  assert.match(pagesLesson.expectedObservation, /發布來源更新網站/u);
  assert.match(pagesLesson.codeWalkthrough, /提交歷史或遠端設定/u);
  assert.match(pagesLesson.codeExample, /actions\/setup-node@v7/u);
  assert.match(pagesLesson.codeExample, /node-version-file: \.nvmrc/u);
  assert.match(pagesLesson.codeExample, /actions\/upload-pages-artifact@v4/u);
  assert.match(pagesLesson.codeExample, /path: dist/u);
  assert.match(pagesLesson.codeExample, /needs: build/u);
  assert.match(pagesLesson.codeExample, /pages: write/u);
  assert.match(pagesLesson.codeExample, /id-token: write/u);
  assert.match(pagesLesson.codeExample, /if: github\.event_name != 'pull_request'/u);
  assert.match(pagesLesson.codeContext, /Settings → Pages/u);
  assert.match(pagesLesson.guidedPractice, /build job/u);
});
