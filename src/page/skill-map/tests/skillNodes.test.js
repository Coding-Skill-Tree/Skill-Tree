import assert from "node:assert/strict";
import test from "node:test";
import { groupSkillNodesByUnit, toSkillNodes } from "../lib/skillNodes.js";

function makeCatalog(overrides = {}) {
  return {
    categories: [{ id: "html", name: "HTML" }],
    skills: [{
      skillId: "H01",
      categoryId: "html",
      unitId: "01",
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

test("passes API unit, XP and question readiness through to skill-map nodes", () => {
  const [node] = toSkillNodes(makeCatalog());

  assert.equal(node.firstPassXp, 100);
  assert.equal(node.unitId, "01");
  assert.equal(node.availableQuestionCount, 8);
  assert.equal(node.requiredQuestionCount, 5);
});

test("uses catalog unit order and keeps nodes with no matching unit visible", () => {
  const units = [
    { id: "02", title: "豐富網頁內容", sortOrder: 2 },
    { id: "01", title: "認識 HTML", sortOrder: 1 },
    { id: "03", title: "尚無節點的單元", sortOrder: 3 },
  ];
  const nodes = [
    { skillId: "H01", unitId: "01" },
    { skillId: "H05", unitId: "01" },
    { skillId: "H06", unitId: "02" },
    { skillId: "H07", unitId: "99" },
    { skillId: "H08", unitId: null },
  ];
  assert.deepEqual(groupSkillNodesByUnit(units, nodes).map(({ id, title, nodes: groupNodes }) => [
    id, title, groupNodes.map(({ skillId }) => skillId),
  ]), [
    ["01", "認識 HTML", ["H01", "H05"]],
    ["02", "豐富網頁內容", ["H06"]],
    [null, "其他節點", ["H07", "H08"]],
  ]);
  assert.deepEqual(groupSkillNodesByUnit(undefined, nodes)[0].nodes, nodes);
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
