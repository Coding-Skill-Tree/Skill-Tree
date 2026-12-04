import test from "node:test";
import assert from "node:assert/strict";
import { getNodeLayout } from "../lib/nodeLayout.js";
import { getNodeRelations } from "../lib/nodeRelations.js";

function node(skillId, x, y, prerequisiteSkillIds = []) {
  return {
    skillId,
    title: skillId.toUpperCase(),
    position: { x, y },
    prerequisiteSkillIds,
  };
}

test("relations use prerequisite skill IDs even when nodes are out of order", () => {
  const layout = getNodeLayout([
    node("react", 2, 1, ["html", "css"]),
    node("css", 1, 0, ["html"]),
    node("html", 0, 0),
  ]);
  const { relations, unresolved } = getNodeRelations(layout);

  assert.deepEqual(
    relations.map(({ fromId, toId }) => [fromId, toId]),
    [["html", "react"], ["css", "react"], ["html", "css"]],
  );
  assert.deepEqual(unresolved, []);
  assert.ok(relations.every(({ path }) => path.startsWith("M ") && path.includes(" C ")));
});

test("missing and self prerequisites do not create false lines", () => {
  const layout = getNodeLayout([
    node("first", 0, 0),
    node("second", 0, 1, ["first", "missing", "second", "first"]),
  ]);
  const { relations, unresolved } = getNodeRelations(layout);

  assert.equal(relations.length, 1);
  assert.equal(relations[0].fromId, "first");
  assert.equal(relations[0].toId, "second");
  assert.deepEqual(unresolved, [
    { prerequisiteId: "missing", skillId: "second" },
    { prerequisiteId: "second", skillId: "second" },
  ]);
});
