import assert from "node:assert/strict";
import test from "node:test";
import { getMemberXp } from "./memberXpService.js";

test("reads the current member XP and parses the decimal string exactly", async () => {
  const paths = [];
  const totalXp = await getMemberXp({
    request: async (path) => {
      paths.push(path);
      return { totalXp: "1250" };
    },
  });

  assert.deepEqual(paths, ["/me/xp"]);
  assert.equal(totalXp, 1250);
});

test("rejects malformed or unsafe XP instead of displaying a fabricated balance", async () => {
  for (const value of [undefined, "-1", "01", "1.5", "9007199254740992"]) {
    await assert.rejects(
      getMemberXp({ request: async () => ({ totalXp: value }) }),
      /XP/u,
    );
  }
});
