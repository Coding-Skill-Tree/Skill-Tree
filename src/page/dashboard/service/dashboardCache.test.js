import assert from "node:assert/strict";
import { test } from "node:test";
import {
  invalidateDashboardCache,
  loadDashboardData,
  readDashboardData,
  setDashboardCacheOwner,
} from "./dashboardCache.js";

test("shares in-flight XP, serves it for 30 seconds, and retains stale data during refresh", async (t) => {
  let now = 1_000;
  t.mock.method(Date, "now", () => now);
  setDashboardCacheOwner("alice");
  t.after(() => setDashboardCacheOwner(null));

  const load = t.mock.fn(async () => 100);
  const first = loadDashboardData("alice", "xp", load);
  assert.equal(loadDashboardData("alice", "xp", load), first);
  assert.equal(await first, 100);
  now += 29_999;
  assert.equal(await loadDashboardData("alice", "xp", load), 100);
  assert.equal(load.mock.callCount(), 1);

  now += 1;
  const refreshed = loadDashboardData("alice", "xp", async () => 150);
  assert.equal(readDashboardData("alice", "xp"), 100);
  assert.equal(await refreshed, 150);
});

test("ignores responses invalidated by a quiz update or a member switch", async (t) => {
  setDashboardCacheOwner("alice");
  t.after(() => setDashboardCacheOwner(null));
  await loadDashboardData("alice", "xp", async () => 25);

  const old = Promise.withResolvers();
  const first = loadDashboardData("alice", "xp", () => old.promise, { force: true });
  invalidateDashboardCache();
  assert.equal(await loadDashboardData("alice", "xp", async () => 50), 50);
  old.resolve(25);
  await first;
  assert.equal(readDashboardData("alice", "xp"), 50);

  const late = Promise.withResolvers();
  const pending = loadDashboardData("alice", "history", () => late.promise);
  setDashboardCacheOwner("bob");
  await loadDashboardData("bob", "history", async () => ["bob"]);
  late.resolve(["alice"]);
  await pending;
  assert.equal(readDashboardData("alice", "history"), undefined);
  assert.deepEqual(readDashboardData("bob", "history"), ["bob"]);
});
