import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_STATS, toSidebarStats } from "./memberStats.js";

test("經驗值換成等級，門檻與儀錶板的 levelConfig 相同", () => {
  assert.deepEqual(toSidebarStats(0), { level: 1, xp: 0 });
  assert.deepEqual(toSidebarStats(99), { level: 1, xp: 99 });
  assert.deepEqual(toSidebarStats(100), { level: 2, xp: 100 });
  assert.deepEqual(toSidebarStats(1499), { level: 4, xp: 1499 });
  assert.deepEqual(toSidebarStats(1500), { level: 5, xp: 1500 });
});

test("超過最高等級的門檻仍是最高等級", () => {
  assert.deepEqual(toSidebarStats(99999), { level: 8, xp: 99999 });
});

test("沒有資料或資料不合法時顯示占位", () => {
  assert.deepEqual(toSidebarStats(undefined), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(null), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(-1), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(1.5), EMPTY_STATS);
});
