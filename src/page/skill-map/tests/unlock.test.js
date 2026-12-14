import test from "node:test";
import assert from "node:assert/strict";
import {
  completeNode,
  getNewlyUnlockedNodes,
  getNodes,
  startNode,
} from "../lib/progress.js";
import { skills } from "../data/skills.js";

test("completing a Demo node reports only its newly unlocked successor", () => {
  const [first, second] = getNodes(skills[0]);
  const before = startNode({}, first.id);
  const after = completeNode(before, first.id);

  assert.deepEqual(
    getNewlyUnlockedNodes(getNodes(skills[0]), before, after).map((node) => node.id),
    [second.id],
  );
  assert.deepEqual(getNewlyUnlockedNodes(getNodes(skills[0]), after, after), []);
});

test("one completion can report every newly unlocked skill", () => {
  const nodes = [
    { id: "A", title: "先修技能" },
    { id: "B", title: "技能 B", prerequisite: "A" },
    { id: "C", title: "技能 C", prerequisite: "A" },
    { id: "D", title: "技能 D", prerequisite: "B" },
  ];
  const before = { A: "in-progress" };
  const after = completeNode(before, "A", new Map(nodes.map((node) => [node.id, node])));

  assert.deepEqual(
    getNewlyUnlockedNodes(nodes, before, after).map((node) => node.id),
    ["B", "C"],
  );
});
