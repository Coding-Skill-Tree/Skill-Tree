import assert from "node:assert/strict";
import test from "node:test";
import { onRequest } from "../functions/[[path]].js";

function makeContext(pathname, response = new Response("app", { headers: { "content-type": "text/html" } })) {
  return {
    request: new Request(`https://skill-tree.example${pathname}`),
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

test("missing static assets and API responses preserve their original response", async () => {
  const asset = new Response("missing asset", { status: 404, headers: { "content-type": "text/plain" } });
  const api = new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  const apiFallback = new Response("API fallback", { headers: { "content-type": "text/html" } });
  assert.equal((await onRequest(makeContext("/assets/missing.js", asset))).status, 404);
  assert.equal((await onRequest(makeContext("/api/me", api))).status, 200);
  assert.equal((await onRequest(makeContext("/api/me", apiFallback))).status, 200);
});
