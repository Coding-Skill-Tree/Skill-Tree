import assert from "node:assert/strict";
import test from "node:test";
import { onRequest } from "../functions/[[path]].js";

function makeContext(
  pathname,
  response = new Response("app", { headers: { "content-type": "text/html" } }),
  env = {},
  hostname = "skill-tree-staging.pages.dev",
) {
  return {
    request: new Request(`https://${hostname}${pathname}`),
    env,
    next: async () => response,
  };
}

test("unknown HTML routes return status 404 while retaining the SPA error page", async () => {
  const response = await onRequest(makeContext("/not-a-real-page"));
  assert.equal(response.status, 404);
  assert.equal(await response.text(), "app");
  assert.equal((await onRequest(makeContext("/profile/not-a-real-page"))).status, 404);
});

test("known application routes continue returning status 200", async () => {
  const response = await onRequest(makeContext("/learn/H01"));
  assert.equal(response.status, 200);
});

test("missing static assets preserve their original response", async () => {
  const asset = new Response("missing asset", { status: 404, headers: { "content-type": "text/plain" } });
  assert.equal((await onRequest(makeContext("/assets/missing.js", asset))).status, 404);
});

test("API requests proxy to the staging API and preserve its response", async (t) => {
  let receivedRequest;
  t.mock.method(globalThis, "fetch", async (request) => {
    receivedRequest = request;
    return Response.json({ success: false, error: { code: "UNAUTHENTICATED" } }, { status: 401 });
  });

  const context = makeContext("/api/me?from=onboarding");
  const response = await onRequest(context);
  assert.equal(new URL(receivedRequest.url).origin, "https://skill-tree-staging-api.zxc555432.workers.dev");
  assert.equal(new URL(receivedRequest.url).pathname, "/api/me");
  assert.equal(new URL(receivedRequest.url).search, "?from=onboarding");
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { success: false, error: { code: "UNAUTHENTICATED" } });
});

test("API proxy uses the configured API origin when provided", async (t) => {
  let receivedRequest;
  t.mock.method(globalThis, "fetch", async (request) => {
    receivedRequest = request;
    return Response.json({ success: true });
  });

  await onRequest(makeContext("/api/me", undefined, { SKILL_TREE_API_URL: "https://api.example.test" }));
  assert.equal(new URL(receivedRequest.url).origin, "https://api.example.test");
});

test("production hostnames proxy API requests to the production API", async (t) => {
  let receivedRequest;
  t.mock.method(globalThis, "fetch", async (request) => {
    receivedRequest = request;
    return Response.json({ success: false }, { status: 401 });
  });

  await onRequest(makeContext("/api/me", undefined, {}, "skill-tree.cc"));
  assert.equal(new URL(receivedRequest.url).origin, "https://skill-tree-production-api.zxc555432.workers.dev");
});
