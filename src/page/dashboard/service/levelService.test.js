import assert from "node:assert/strict";
import test from "node:test";
import {
  getCurrentLevel,
  getLevelProgress,
  hasLeveledUp,
} from "./levelService.js";

test("XP zero starts at level one", () => {
  const progress = getLevelProgress(0);

  assert.equal(progress.currentLevel.level, 1);
  assert.equal(progress.levelPercent, 0);
  assert.equal(progress.requiredXp, 100);
});

test("an exact threshold starts the next level", () => {
  const progress = getLevelProgress(100);

  assert.equal(progress.currentLevel.level, 2);
  assert.equal(progress.levelPercent, 0);
  assert.equal(progress.requiredXp, 200);
});

test("XP above a threshold advances progress within that level", () => {
  const progress = getLevelProgress(200);

  assert.equal(progress.currentLevel.level, 2);
  assert.equal(progress.levelPercent, 50);
  assert.equal(progress.requiredXp, 100);
});

test("XP crossing multiple levels resolves to the highest reached level", () => {
  assert.equal(getCurrentLevel(750).level, 4);
  assert.equal(hasLeveledUp(0, 750), true);
});

test("XP below the next threshold does not level up", () => {
  assert.equal(hasLeveledUp(100, 299), false);
});

test("invalid XP is rejected", () => {
  for (const xp of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "50", Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(getCurrentLevel(xp), undefined);
    assert.equal(getLevelProgress(xp), undefined);
  }
  assert.equal(hasLeveledUp(-1, 50), false);
});

test("the maximum level is capped at 100 percent", () => {
  for (const xp of [12700, 14750]) {
    const progress = getLevelProgress(xp);

    assert.equal(progress.currentLevel.level, 8);
    assert.equal(progress.nextLevel.level, 8);
    assert.equal(progress.requiredXp, 0);
    assert.equal(progress.levelPercent, 100);
    assert.equal(progress.highestLevelMsg, "已達到最高等級");
  }
});
