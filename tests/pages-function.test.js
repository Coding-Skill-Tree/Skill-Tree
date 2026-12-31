import assert from "node:assert/strict";
import test from "node:test";
import pagesWorker from "../public/_worker.js";

function makeEnv(response = new Response("app", { headers: { "content-type": "text/html" } }), overrides = {}) {
  return { ASSETS: { fetch: async () => response }, ...overrides };
}

const request = (path, hostname = "skill-tree.cc") => new Request(`https://${hostname}${path}`);

test("unknown HTML routes return 404 while retaining the SPA page", async () => {
  const response = await pagesWorker.fetch(request("/not-a-real-page"), makeEnv());
  assert.equal(response.status, 404);
  assert.equal(await response.text(), "app");
  assert.equal((await pagesWorker.fetch(request("/profile/not-a-real-page"), makeEnv())).status, 404);
});

test("known application routes return 200", async () => {
  for (const path of ["/", "/onboarding", "/learn/H01", "/quiz/attempts/123/result"]) {
    assert.equal((await pagesWorker.fetch(request(path), makeEnv())).status, 200);
  }
});

test("missing static assets preserve their original response", async () => {
  const asset = new Response("missing asset", { status: 404, headers: { "content-type": "text/plain" } });
  assert.equal((await pagesWorker.fetch(request("/assets/missing.js"), makeEnv(asset))).status, 404);
});

test("production API requests preserve the path, query, and response", async (t) => {
  let receivedRequest;
  t.mock.method(globalThis, "fetch", async (upstream) => {
    receivedRequest = upstream;
    return Response.json({ success: false, error: { code: "UNAUTHENTICATED" } }, { status: 401 });
  });
  const response = await pagesWorker.fetch(request("/api/me?from=onboarding"), makeEnv());
  const url = new URL(receivedRequest.url);
  assert.equal(url.origin, "https://skill-tree-production-api.zxc555432.workers.dev");
  assert.equal(url.pathname, "/api/me");
  assert.equal(url.search, "?from=onboarding");
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { success: false, error: { code: "UNAUTHENTICATED" } });
});

test("non-production preview hosts use the staging API", async (t) => {
  let receivedRequest;
  t.mock.method(globalThis, "fetch", async (upstream) => {
    receivedRequest = upstream;
    return Response.json({ success: true });
  });
  await pagesWorker.fetch(request("/api/me", "preview.example.test"), makeEnv());
  assert.equal(new URL(receivedRequest.url).origin, "https://skill-tree-staging-api.zxc555432.workers.dev");
});

test("API proxy honors the configured origin", async (t) => {
  let receivedRequest;
  t.mock.method(globalThis, "fetch", async (upstream) => {
    receivedRequest = upstream;
    return Response.json({ success: true });
  });
  await pagesWorker.fetch(request("/api/me"), makeEnv(undefined, { SKILL_TREE_API_URL: "https://api.example.test" }));
  assert.equal(new URL(receivedRequest.url).origin, "https://api.example.test");
});

test("invalid API origins return a host-specific service error", async () => {
  const response = await pagesWorker.fetch(
    request("/api/me"),
    makeEnv(undefined, { SKILL_TREE_API_URL: "invalid" }),
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "PRODUCTION_API_UNAVAILABLE" });
});
