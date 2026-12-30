import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { transformWithOxc } from "vite";

const cards = [
  ["AchievementList", "/api/progress/achievements"],
  ["XpOverview", "/api/me/xp"],
  ["LevelOverview", "/api/me/xp"],
];

test("Dashboard cards report standalone 401s only while mounted", async (t) => {
  // Run the real card effects and API clients without a DOM or a new test dependency.
  const stateKey = Symbol.for("skill-tree.dashboard-card-test");
  const reactStub = `data:text/javascript,${encodeURIComponent(`
    const state = () => globalThis[Symbol.for("skill-tree.dashboard-card-test")];
    export function useState(value) {
      const model = state();
      if (!model.values) return [value, (next) => model.updates.push(next)];
      const i = model.index++;
      if (!(i in model.values)) model.values[i] = value;
      return [model.values[i], (next) => {
        model.values[i] = typeof next === "function" ? next(model.values[i]) : next;
      }];
    }
    export const useRef = (current) => ({ current });
    export const useEffect = (effect) => { state().effect = effect; };
  `)}`;
  const emptyCss = "data:text/javascript,export%20%7B%7D";
  const sources = new Map();
  for (const [name] of cards) {
    const url = new URL(`./${name}/${name}.jsx`, import.meta.url);
    const { code } = await transformWithOxc(await readFile(url, "utf8"), url.pathname, {
      jsx: { runtime: "automatic" },
    });
    sources.set(url.href, code);
  }
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (sources.has(context.parentURL)) {
        if (specifier === "react") return { url: reactStub, shortCircuit: true };
        if (specifier.endsWith(".css")) return { url: emptyCss, shortCircuit: true };
        if (specifier.endsWith(".png")) {
          return { url: "data:text/javascript,export%20default%20''", shortCircuit: true };
        }
      }
      if (/\.(?:png|jpe?g|svg|woff2?|ttf)$/u.test(specifier)) {
        return { url: "data:text/javascript,export%20default%20%22%22", shortCircuit: true };
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      if (sources.has(url)) return { format: "module", source: sources.get(url), shortCircuit: true };
      return next(url, context);
    },
  });
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: new EventTarget() });
  t.after(() => {
    hooks.deregister();
    delete globalThis[stateKey];
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete globalThis.window;
  });

  for (const [name, path] of cards) {
    const { default: Card } = await import(`./${name}/${name}.jsx`);
    for (const [status, unmount] of [[401, false], [500, false], [401, true]]) {
      await t.test(`${name} HTTP ${status}${unmount ? " after unmount" : ""}`, async (caseTest) => {
        const state = { updates: [] };
        globalThis[stateKey] = state;
        const response = Promise.withResolvers();
        const fetch = caseTest.mock.method(globalThis, "fetch", () => response.promise);
        const onUnauthorized = caseTest.mock.fn();
        Card({ onUnauthorized });
        const cleanup = state.effect();
        try {
          assert.equal(fetch.mock.callCount(), 1);
          assert.equal(fetch.mock.calls[0].arguments[0], path);
          if (unmount) cleanup();
          state.updates.length = 0;
          response.resolve(new Response(JSON.stringify({ success: false, error: { code: "TEST_ERROR" } }), { status }));
          await setImmediate();
          assert.equal(onUnauthorized.mock.callCount(), status === 401 && !unmount ? 1 : 0);
          assert.equal(state.updates.some((value) => typeof value === "string" && value.includes("無法載入")), status === 500);
          if (unmount) assert.deepEqual(state.updates, []);
        } finally {
          if (!unmount) cleanup();
        }
      });
    }
  }

  await t.test("achievement count is shown only for a loaded, nonempty catalog", async (caseTest) => {
    const { default: AchievementList } = await import("./AchievementList/AchievementList.jsx");
    const state = { values: [], updates: [] };
    globalThis[stateKey] = state;
    let response;
    caseTest.mock.method(globalThis, "fetch", () => response.promise);
    const onUnauthorized = caseTest.mock.fn();
    const render = () => {
      state.index = 0;
      return AchievementList({ onUnauthorized });
    };
    const find = (node, predicate) => {
      if (!node || typeof node !== "object") return undefined;
      if (predicate(node)) return node;
      return [node.props?.children].flat().map((child) => find(child, predicate)).find(Boolean);
    };
    const count = () => find(render(), (node) => node.props?.className === "achievement-count");
    const load = () => {
      response = Promise.withResolvers();
      render();
      return state.effect();
    };
    const success = (items) => new Response(JSON.stringify({ success: true, data: { items } }));
    const locked = { id: "one", name: "One", description: "First", status: "locked", earnedAt: null };
    const earned = { ...locked, id: "two", status: "earned", earnedAt: "2026-12-13T00:00:00Z" };

    let cleanup = load();
    try {
      assert.equal(count(), undefined);
      response.resolve(new Response(JSON.stringify({ success: false }), { status: 500 }));
      await setImmediate();
      assert.equal(count(), undefined);
      const retry = find(render(), (node) => node.type === "button");
      retry.props.onClick();
      assert.equal(count(), undefined);
      cleanup();
      cleanup = load();
      response.resolve(success([locked, earned]));
      await setImmediate();
      assert.equal(count().props.children.join(""), "已取得 1 / 2 項");

      cleanup();
      cleanup = load();
      response.resolve(success([locked]));
      await setImmediate();
      assert.equal(count().props.children.join(""), "已取得 0 / 1 項");

      cleanup();
      cleanup = load();
      response.resolve(success([]));
      await setImmediate();
      assert.equal(count(), undefined);
      assert.ok(find(render(), (node) => node.props?.children === "目前沒有成就資料。"));

      cleanup();
      cleanup = load();
      response.resolve(success([{ ...locked, status: "unknown" }]));
      await setImmediate();
      assert.equal(count(), undefined);
      assert.ok(find(render(), (node) => node.props?.role === "alert"));
    } finally {
      cleanup();
    }
  });
});
