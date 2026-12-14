import assert from "node:assert/strict";
import test from "node:test";
import { toSkillNodes } from "../lib/skillNodes.js";

function makeCatalog(overrides = {}) {
  return {
    categories: [{ id: "html", name: "HTML" }],
    skills: [{
      skillId: "H01",
      categoryId: "html",
      title: "認識網頁與 HTML",
      description: "HTML 與瀏覽器",
      nodeType: "lesson",
      firstPassXp: 100,
      availableQuestionCount: 8,
      requiredQuestionCount: 5,
      learningItems: ["認識 HTML"],
      position: { x: 0, y: 0 },
      catalogVersion: 2,
      sortOrder: 1,
      prerequisiteSkillIds: [],
      ...overrides,
    }],
  };
}

test("passes API XP and question readiness through to skill-map nodes", () => {
  const [node] = toSkillNodes(makeCatalog());

  assert.equal(node.firstPassXp, 100);
  assert.equal(node.availableQuestionCount, 8);
  assert.equal(node.requiredQuestionCount, 5);
});

test("rejects missing or invalid XP and question-readiness fields", () => {
  for (const overrides of [
    { firstPassXp: undefined },
    { firstPassXp: -1 },
    { availableQuestionCount: undefined },
    { availableQuestionCount: -1 },
    { requiredQuestionCount: undefined },
    { requiredQuestionCount: 0 },
  ]) {
    assert.throws(() => toSkillNodes(makeCatalog(overrides)), /技能節點資料格式錯誤/u);
  }
});
