import assert from "node:assert/strict";
import test from "node:test";
import { getMemberAchievements } from "./achievementService.js";

test("reads achievement definitions and earned state from the member API", async (t) => {
  const data = { items: [
    { id: "skill-adventurer", status: "earned", earnedAt: "2026-01-01T00:00:00Z" },
    { id: "skill-tree-complete", status: "locked", earnedAt: null },
  ] };
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ success: true, data }),
  );

  assert.deepEqual(await getMemberAchievements(), data);
  assert.equal(fetch.mock.calls[0].arguments[0], "/api/progress/achievements");
  assert.equal(fetch.mock.calls[0].arguments[1].credentials, "include");
});
