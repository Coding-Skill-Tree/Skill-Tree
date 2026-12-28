import assert from "node:assert/strict";
import test from "node:test";
import { getTrackPreview, getTreeRoutes } from "../lib/catalogTree.js";

const nodes = ["H01", "H02", "H03", "H04", "H05"].map((skillId, index, ids) => ({
  skillId,
  prerequisiteSkillIds: index ? [ids[index - 1]] : [],
}));
const units = [{ nodes: nodes.slice(0, 2) }, { nodes: nodes.slice(2) }];

test("shows the first two nodes before any progress, and follows progress across units", () => {
  assert.deepEqual(getTrackPreview(units, new Set()), nodes.slice(0, 2));
  assert.deepEqual(getTrackPreview(units, new Set(["H01", "H02"])), nodes.slice(1, 4));
  assert.deepEqual(getTrackPreview(units, new Set(nodes.map(({ skillId }) => skillId))), nodes.slice(3));
});

test("reroutes through the gaps after a track grows or the canvas resizes", () => {
  const boxes = {
    start: { x: 250, top: 0, bottom: 46 },
    html: { x: 250, top: 94, bottom: 394 },
    css: { x: 120, top: 442, bottom: 722 },
    javascript: { x: 380, top: 442, bottom: 722 },
    react: { x: 250, top: 770, bottom: 1050 },
    git: { x: 640, top: 166, bottom: 446 },
    finish: { x: 250, top: 1098, bottom: 1144 },
  };
  const initial = getTreeRoutes(boxes);
  assert.equal(initial.length, 8);

  const expanded = getTreeRoutes({
    ...boxes,
    css: { ...boxes.css, bottom: 942 },
    react: { x: 290, top: 990, bottom: 1270 },
    finish: { x: 290, top: 1318, bottom: 1364 },
  });
  assert.equal(expanded.find(({ from, to }) => from === "javascript" && to === "react").path,
    "M 380 722 V 966 H 306 V 986");
  assert.equal(expanded.find(({ from, to }) => from === "git" && to === "finish").path,
    "M 640 446 V 1294 H 306 V 1314");
});

test("only connects tracks present in the catalog and keeps Git independent", () => {
  const box = { x: 120, top: 100, bottom: 150 };
  const routes = getTreeRoutes({ start: box, html: box, git: box, finish: box });
  assert.deepEqual(routes.map(({ from, to }) => [from, to]), [
    ["start", "html"], ["start", "git"], ["git", "finish"],
  ]);
});
