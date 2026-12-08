import assert from "node:assert/strict";
import test from "node:test";
import { achievementDefinitions, evaluateAchievements } from "./achievementService.js";

const ids = (count) => Array.from({ length: count }, (_, index) => `skill-${index + 1}`);
const byId = (achievements, id) => achievements.find((achievement) => achievement.id === id);

test("returns locked achievements below all thresholds", () => {
  const result = evaluateAchievements({ totalXp: 99, completedSkillIds: [] });
  assert.equal(result.length, 5);
  assert.ok(result.every((achievement) => achievement.status === "locked"));
});

test("exact XP and skill thresholds qualify", () => {
  const result = evaluateAchievements({ totalXp: 500, completedSkillIds: ids(10) });
  assert.equal(byId(result, "first-steps").eligible, true);
  assert.equal(byId(result, "keep-improving").eligible, true);
  assert.equal(byId(result, "learning-beginner").eligible, true);
  assert.equal(byId(result, "steady-growth").eligible, true);
  assert.equal(byId(result, "skill-explorer").eligible, true);
});

test("values above thresholds qualify multiple achievements together", () => {
  const result = evaluateAchievements({ totalXp: "1000", completedSkillIds: ids(12) });
  assert.equal(result.filter((achievement) => achievement.eligible).length, 5);
});

test("duplicate skill IDs do not inflate completion count", () => {
  const result = evaluateAchievements({ totalXp: 0, completedSkillIds: ["same", "same", "other"] });
  assert.equal(byId(result, "learning-beginner").eligible, true);
  assert.equal(byId(result, "steady-growth").eligible, false);
});

test("repeated evaluation is deterministic and persisted awards are not duplicated", () => {
  const input = { totalXp: 100, completedSkillIds: ["skill-1"] };
  const first = evaluateAchievements(input);
  const second = evaluateAchievements(input);
  assert.deepEqual(second, first);
  const persisted = evaluateAchievements({ ...input, earnedAchievementIds: ["first-steps", "first-steps"] });
  assert.equal(byId(persisted, "first-steps").status, "earned");
  assert.equal(persisted.filter((achievement) => achievement.id === "first-steps").length, 1);
});

test("missing or invalid source values are rejected instead of treated as zero", () => {
  assert.throws(() => evaluateAchievements({ completedSkillIds: [] }), /totalXp/);
  assert.throws(() => evaluateAchievements({ totalXp: 0 }), /completedSkillIds/);
  assert.throws(() => evaluateAchievements({ totalXp: -1, completedSkillIds: [] }), /totalXp/);
  assert.throws(() => evaluateAchievements({ totalXp: "01", completedSkillIds: [] }), /totalXp/);
  assert.throws(() => evaluateAchievements({ totalXp: 0, completedSkillIds: [null] }), /completedSkillIds/);
});

test("achievement rules have stable unique identifiers", () => {
  assert.equal(new Set(achievementDefinitions.map(({ id }) => id)).size, achievementDefinitions.length);
});
