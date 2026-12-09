import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_STATS, toSidebarStats } from "./memberStats.js";

test("經驗值換成等級，門檻與儀錶板的 levelConfig 相同", () => {
  assert.deepEqual(toSidebarStats(0), { level: 1, xp: 0 });
  assert.deepEqual(toSidebarStats(49), { level: 1, xp: 49 });
  assert.deepEqual(toSidebarStats(50), { level: 2, xp: 50 });
  assert.deepEqual(toSidebarStats(349), { level: 4, xp: 349 });
  assert.deepEqual(toSidebarStats(350), { level: 5, xp: 350 });
});

test("超過最高等級的門檻仍是最高等級", () => {
  assert.deepEqual(toSidebarStats(99999), { level: 5, xp: 99999 });
});

test("沒有資料或資料不合法時顯示占位", () => {
  assert.deepEqual(toSidebarStats(undefined), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(null), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(-1), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(1.5), EMPTY_STATS);
});
