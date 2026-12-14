import assert from "node:assert/strict";
import test from "node:test";
import { mapCatalogToSkillMap } from "./skillCatalog.js";

test("maps category content, question readiness, and XP from the catalog API", () => {
  const catalog = {
    catalogVersion: 2,
    categories: [
      {
        id: "html",
        name: "HTML",
        description: "網頁結構與基礎",
        goal: "能獨立建立語意正確的網頁。",
        intro: "從網頁結構開始。",
        introObjectives: ["認識 HTML"],
        sortOrder: 1,
      },
    ],
    skills: [
      {
        skillId: "H01",
        categoryId: "html",
        category: "HTML",
        title: "認識網頁與 HTML",
        description: "HTML 與瀏覽器",
        learningItems: ["HTML 基礎"],
        nodeType: "lesson",
        firstPassXp: 100,
        availableQuestionCount: 8,
        requiredQuestionCount: 5,
        position: { x: 0, y: 0 },
        catalogVersion: 2,
        sortOrder: 1,
        prerequisiteSkillIds: [],
      },
    ],
  };

  const mapped = mapCatalogToSkillMap(catalog);
  const html = mapped.skills[0];
  const node = html.units[0].nodes[0];

  assert.equal(html.description, "網頁結構與基礎");
  assert.equal(html.goal, "能獨立建立語意正確的網頁。");
  assert.equal(html.intro, "從網頁結構開始。");
  assert.deepEqual(html.introObjectives, ["認識 HTML"]);
  assert.equal(node.firstPassXp, 100);
  assert.equal(node.availableQuestionCount, 8);
  assert.equal(node.requiredQuestionCount, 5);
});
