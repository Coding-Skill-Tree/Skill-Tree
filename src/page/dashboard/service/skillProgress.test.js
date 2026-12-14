import assert from "node:assert/strict";
import test from "node:test";
import { aggregateSkillProgress, loadSkillProgress } from "./skillProgress.js";

const catalog = {
  catalogVersion: 12,
  categories: [
    { id: "html", name: "HTML", sortOrder: 1 },
    { id: "css", name: "CSS", sortOrder: 2 },
    { id: "js", name: "JavaScript", sortOrder: 3 },
  ],
  skills: [
    { skillId: "h1", categoryId: "html" },
    { skillId: "h2", categoryId: "html" },
    { skillId: "c1", categoryId: "css" },
    { skillId: "j1", categoryId: "js" },
    { skillId: "lost", categoryId: "missing" },
  ],
};

test("aggregates overall and per-category completion, ignoring unknown completed IDs", () => {
  const result = aggregateSkillProgress(catalog, {
    catalogVersion: 12,
    revision: "9223372036854775807",
    completedSkillIds: ["h1", "h1", "c1", "unknown"],
  });
  assert.equal(result.total, 5);
  assert.equal(result.completed, 2);
  assert.equal(result.incomplete, 3);
  assert.equal(result.percent, 40);
  assert.equal(result.revision, "9223372036854775807");
  assert.deepEqual(result.categories.map(({ name, completed, total, percent }) => ({ name, completed, total, percent })), [
    { name: "HTML", completed: 1, total: 2, percent: 50 },
    { name: "CSS", completed: 1, total: 1, percent: 100 },
    { name: "JavaScript", completed: 0, total: 1, percent: 0 },
    { name: "未分類", completed: 0, total: 1, percent: 0 },
  ]);
});

test("handles no skills and no completions without division errors", () => {
  const result = aggregateSkillProgress({ catalogVersion: 1, categories: [], skills: [] }, {
    catalogVersion: 1,
    revision: "0",
    completedSkillIds: ["stale"],
  });
  assert.equal(result.total, 0);
  assert.equal(result.completed, 0);
  assert.equal(result.incomplete, 0);
  assert.equal(result.percent, 0);
  assert.deepEqual(result.categories, []);
});

test("uses a category label when a category record is missing", () => {
  const result = aggregateSkillProgress({ catalogVersion: 2, categories: [], skills: [
    { skillId: "x", categoryId: "orphan", category: "資料缺漏分類" },
  ] }, { catalogVersion: 2, revision: "1", completedSkillIds: ["x"] });
  assert.deepEqual(result.categories.map(({ name, completed, total }) => ({ name, completed, total })), [
    { name: "資料缺漏分類", completed: 1, total: 1 },
  ]);
});

function responseFor(version, revision = "0") {
  return (path) => path === "/skills"
    ? { ...catalog, catalogVersion: version }
    : { catalogVersion: version, revision, completedSkillIds: ["h1"] };
}

test("loads matching versions once and shows zero progress for a new member", async () => {
  const calls = [];
  const result = await loadSkillProgress({
    request: async (path) => {
      calls.push(path);
      return path === "/skills" ? catalog : {
        catalogVersion: 12,
        revision: "0",
        completedSkillIds: [],
      };
    },
  });

  assert.deepEqual(calls, ["/skills", "/progress"]);
  assert.equal(result.catalogVersion, 12);
  assert.equal(result.revision, "0");
  assert.equal(result.total, 5);
  assert.equal(result.completed, 0);
  assert.equal(result.percent, 0);
  assert.deepEqual(result.categories.map(({ completed, total, percent }) => [completed, total, percent]), [
    [0, 2, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0],
  ]);
});

test("uses both responses from the single retry and preserves the new revision", async () => {
  const responses = [
    {
      "/skills": catalog,
      "/progress": { catalogVersion: 11, revision: "2", completedSkillIds: ["h1"] },
    },
    {
      "/skills": { ...catalog, catalogVersion: 13, skills: [{ skillId: "new", categoryId: "css" }] },
      "/progress": { catalogVersion: 13, revision: "9223372036854775807", completedSkillIds: ["new"] },
    },
  ];
  const calls = [];
  const result = await loadSkillProgress({
    request: async (path) => {
      const attempt = Math.floor(calls.length / 2);
      calls.push(path);
      return responses[attempt][path];
    },
  });

  assert.deepEqual(calls, ["/skills", "/progress", "/skills", "/progress"]);
  assert.equal(result.catalogVersion, 13);
  assert.equal(result.revision, "9223372036854775807");
  assert.equal(result.completed, 1);
  assert.equal(result.total, 1);
  assert.equal(result.percent, 100);
  assert.deepEqual(result.categories.map(({ id }) => id), ["css"]);
});

test("reports a version mismatch after the single retry", async () => {
  let requestCount = 0;
  await assert.rejects(
    loadSkillProgress({
      request: async (path) => {
        requestCount += 1;
        return responseFor(path === "/skills" ? 12 : 11)(path);
      },
    }),
    /技能目錄正在更新/u,
  );
  assert.equal(requestCount, 4);
});

for (const endpoint of ["/skills", "/progress"]) {
  test(`propagates a failure from ${endpoint} without retrying`, async () => {
    const failure = new Error("API unavailable");
    const calls = [];
    await assert.rejects(
      loadSkillProgress({
        request: async (path) => {
          calls.push(path);
          if (path === endpoint) throw failure;
          return responseFor(12)(path);
        },
      }),
      (error) => error === failure,
    );
    assert.deepEqual(calls, ["/skills", "/progress"]);
  });
}

