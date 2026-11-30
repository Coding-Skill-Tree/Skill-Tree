import test from "node:test";
import assert from "node:assert/strict";
import { ApiRequestError } from "../../../services/api.js";
import {
  getSkillCatalogErrorMessage,
  loadSkillCatalog,
} from "../lib/catalog.js";

test("catalog failures produce actionable messages without exposing server errors", () => {
  assert.match(
    getSkillCatalogErrorMessage(new TypeError("Failed to fetch")),
    /無法連接.*重試/,
  );
  assert.match(
    getSkillCatalogErrorMessage(new ApiRequestError(503, { message: "database secret" })),
    /暫時無法使用/,
  );
  assert.doesNotMatch(
    getSkillCatalogErrorMessage(new ApiRequestError(503, { message: "database secret" })),
    /database secret/,
  );
  assert.match(
    getSkillCatalogErrorMessage(new ApiRequestError(200, { code: "INVALID_RESPONSE" })),
    /回應格式有誤/,
  );
  assert.match(getSkillCatalogErrorMessage(new Error("bad catalog")), /資料格式有誤/);
});

test("malformed catalog data rejects instead of appearing empty", async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    data: { catalogVersion: 1, categories: [null], skills: [] },
  }));
  try {
    await assert.rejects(loadSkillCatalog(), /技能目錄格式錯誤/);
  } finally {
    globalThis.fetch = previousFetch;
  }
});
