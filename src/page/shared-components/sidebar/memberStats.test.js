import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_STATS, toSidebarStats } from "./memberStats.js";

test("經驗值換成等級，門檻與儀錶板的 levelConfig 相同", () => {
  assert.deepEqual(toSidebarStats(0), { level: 1, xp: 0, percent: 0 });
  assert.deepEqual(toSidebarStats(99), { level: 1, xp: 99, percent: 99 });
  assert.deepEqual(toSidebarStats(100), { level: 2, xp: 100, percent: 0 });
  assert.deepEqual(toSidebarStats(1499), { level: 4, xp: 1499, percent: 99 });
  assert.deepEqual(toSidebarStats(1500), { level: 5, xp: 1500, percent: 0 });
});

test("進度百分比是目前等級內的進度，不是總經驗值", () => {
  // LV 2 門檻 100、LV 3 門檻 300：200 XP 剛好走完一半
  assert.equal(toSidebarStats(200).percent, 50);
});

test("超過最高等級的門檻仍是最高等級，進度滿格", () => {
  assert.deepEqual(toSidebarStats(99999), { level: 8, xp: 99999, percent: 100 });
});

test("沒有資料或資料不合法時顯示占位，進度條為空", () => {
  assert.deepEqual(toSidebarStats(undefined), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(null), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(-1), EMPTY_STATS);
  assert.deepEqual(toSidebarStats(1.5), EMPTY_STATS);
  assert.equal(EMPTY_STATS.percent, 0);
});
