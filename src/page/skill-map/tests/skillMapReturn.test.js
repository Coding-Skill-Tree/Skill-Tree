import assert from "node:assert/strict";
import test from "node:test";
import {
  clearSkillMapReturn,
  rememberSkillMapReturn,
  resolveSkillMapSelection,
} from "../lib/skillMapReturn.js";

const nodes = [
  { skillId: "H01", categoryId: "html" },
  { skillId: "C01", categoryId: "css" },
  { skillId: "C02", categoryId: "css" },
  { skillId: "J01", categoryId: "javascript" },
];

function makeStorage() {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  };
}

test("returning from a CSS quiz selects its original node", () => {
  const storage = makeStorage();
  rememberSkillMapReturn("member-1", "C02", storage);

  assert.equal(resolveSkillMapSelection(nodes, "", "member-1", storage), "C02");
  assert.equal(resolveSkillMapSelection(nodes, "", "member-1", storage), "C02");

  clearSkillMapReturn("member-1", storage);
  assert.equal(resolveSkillMapSelection(nodes, "", "member-1", storage), null);
});

test("an explicit classification takes priority over a pending quiz return", () => {
  const storage = makeStorage();
  rememberSkillMapReturn("member-1", "C02", storage);
  assert.equal(resolveSkillMapSelection(nodes, "?category=javascript", "member-1", storage), "J01");
});

test("ignores another member's quiz return and removed skills", () => {
  const storage = makeStorage();
  rememberSkillMapReturn("member-1", "C02", storage);
  assert.equal(resolveSkillMapSelection(nodes, "", "member-2", storage), null);
  assert.equal(resolveSkillMapSelection(nodes.slice(0, 2), "", "member-1", storage), null);
});

test("unavailable session storage does not prevent using the skill map", () => {
  const storage = {
    getItem() { throw new Error("Storage unavailable"); },
    setItem() { throw new Error("Storage unavailable"); },
    removeItem() { throw new Error("Storage unavailable"); },
  };
  assert.doesNotThrow(() => rememberSkillMapReturn("member-1", "C02", storage));
  assert.equal(resolveSkillMapSelection(nodes, "", "member-1", storage), null);
  assert.equal(resolveSkillMapSelection(nodes, "?category=css", "member-1", storage), "C01");
  assert.doesNotThrow(() => clearSkillMapReturn("member-1", storage));
});
