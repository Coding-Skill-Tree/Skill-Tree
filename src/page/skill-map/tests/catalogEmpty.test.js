import test from "node:test";
import assert from "node:assert/strict";
import { loadSkillCatalog } from "../lib/catalog.js";
import { toSkillNodes } from "../lib/skillNodes.js";

test("empty catalog and category-only catalog remain valid empty data", async () => {
  const previousFetch = globalThis.fetch;
  try {
    for (const categories of [[], [{ id: "web", name: "網頁基礎" }]]) {
      globalThis.fetch = async () => new Response(JSON.stringify({
        success: true,
        data: { catalogVersion: 1, categories, skills: [] },
      }));
      const catalog = await loadSkillCatalog();
      assert.deepEqual(catalog.categories, categories);
      assert.deepEqual(toSkillNodes(catalog), []);
    }
  } finally {
    globalThis.fetch = previousFetch;
  }
});
