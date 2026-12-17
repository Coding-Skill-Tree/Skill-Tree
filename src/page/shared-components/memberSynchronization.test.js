import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { setImmediate } from "node:timers/promises";
import { transformWithOxc } from "vite";
import { getCachedMember, getCachedXp, setCachedMember, setCachedXp } from "./sidebar/memberCache.js";

test("shared session rejects old identity, unauthorized and XP responses", async (t) => {
  const providerUrl = new URL("./RequireMember.jsx", import.meta.url).href;
  const xpUrl = new URL("./sidebar/useMemberXp.js", import.meta.url).href;
  const { code } = await transformWithOxc(await readFile(new URL(providerUrl), "utf8"), providerUrl, {
    jsx: { runtime: "automatic" },
  });
  const key = Symbol.for("skill-tree.member-session-test");
  const moduleUrl = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
  const react = moduleUrl(`
    const state = () => globalThis[Symbol.for("skill-tree.member-session-test")];
    export function useState(initial) {
      const model = state();
      const i = model.index++;
      if (!(i in model.values)) model.values[i] = typeof initial === "function" ? initial() : initial;
      return [model.values[i], value => {
        model.values[i] = typeof value === "function" ? value(model.values[i]) : value;
      }];
    }
    export const useRef = value => useState(() => ({ current: value }))[0];
    export const useMemo = create => create();
    export const useCallback = callback => callback;
    export const useEffect = effect => { state().effects.push(effect); };
  `);
  const router = moduleUrl('export const Navigate = "navigate"; export const useLocation = () => ({ pathname: "/dashboard" });');
  const pageStatus = moduleUrl('export default "page-status";');
  const context = moduleUrl(`
    export const useMember = () => globalThis[Symbol.for("skill-tree.member-session-test")].context;
  `);
  const hooks = registerHooks({
    resolve(specifier, options, next) {
      const parent = options.parentURL;
      if ((parent === providerUrl || parent === xpUrl) && specifier === "react") return { url: react, shortCircuit: true };
      if (parent === providerUrl && specifier === "react-router-dom") return { url: router, shortCircuit: true };
      if (parent === providerUrl && specifier.endsWith("/PageStatus.jsx")) return { url: pageStatus, shortCircuit: true };
      if (parent === xpUrl && specifier === "../memberContext.js") return { url: context, shortCircuit: true };
      if (parent?.endsWith("/memberAuth.js") && specifier === "./api") return next("./api.js", options);
      return next(specifier, options);
    },
    load(url, options, next) {
      if (url === providerUrl) return { format: "module", source: code, shortCircuit: true };
      return next(url, options);
    },
  });
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  Object.defineProperty(globalThis, "window", { configurable: true, value: new EventTarget() });
  Object.defineProperty(globalThis, "document", { configurable: true, value: document });
  t.after(() => {
    hooks.deregister();
    setCachedMember(undefined);
    setCachedXp(undefined);
    delete globalThis[key];
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete globalThis.window;
    if (originalDocument) Object.defineProperty(globalThis, "document", originalDocument);
    else delete globalThis.document;
  });

  const { default: RequireMember } = await import("./RequireMember.jsx");
  const { useMemberXp } = await import("./sidebar/useMemberXp.js");
  const a = { userId: "A", username: "Alpha", onboardingCompleted: true };
  const b = { userId: "B", username: "Beta", onboardingCompleted: true };
  const model = () => ({ values: [], index: 0 });
  const render = (state, component) => {
    globalThis[key] = state;
    state.index = 0;
    state.effects = [];
    return component();
  };
  const renderProvider = (state) => render(state, () => RequireMember({ children: "protected" }));
  const reply = (data) => new Response(JSON.stringify({ success: true, data }));
  const unauthorized = () => new Response(JSON.stringify({ success: false }), { status: 401 });

  for (const [label, staleResponse] of [["success", () => reply(a)], ["401", unauthorized]]) {
    await t.test(`B survives stale A /me ${label}`, async (caseTest) => {
      const oldMember = Promise.withResolvers();
      caseTest.mock.method(globalThis, "fetch", () => oldMember.promise);
      setCachedMember(a);
      setCachedXp(100);
      const provider = model();
      const operations = renderProvider(provider).props.value;
      const stop = provider.effects[0]();
      try {
        const outdated = operations.beginVerification();
        const current = operations.beginVerification();
        assert.equal(operations.acceptVerifiedMember(current, b), true);
        assert.equal(getCachedXp(), undefined);
        oldMember.resolve(staleResponse());
        await setImmediate();
        assert.equal(operations.acceptVerifiedMember(outdated, a), false);
        operations.invalidateSession(outdated);
        operations.updateMember({ ...a, username: "Late A" });
        assert.deepEqual(renderProvider(provider).props.value.user, b);
        assert.deepEqual(getCachedMember(), b);

        const edited = { ...b, username: "Edited B" };
        operations.updateMember(edited);
        assert.deepEqual(renderProvider(provider).props.value.user, edited);
        assert.deepEqual(getCachedMember(), edited);
        setCachedXp(4);
        operations.invalidateSession(current);
        assert.equal(renderProvider(provider).props.to, "/login");
        assert.equal(getCachedMember(), null);
        assert.equal(getCachedXp(), undefined);
        assert.equal(operations.acceptVerifiedMember(current, b), false);
      } finally {
        stop();
      }
    });
  }

  await t.test("verified onboarding result clears the previous member", () => {
    setCachedMember(a);
    setCachedXp(100);
    const provider = model();
    const value = renderProvider(provider).props.value;
    assert.equal(value.acceptVerifiedMember(value.beginVerification(), { ...b, onboardingCompleted: false }), false);
    assert.equal(renderProvider(provider).props.to, "/onboarding");
    assert.equal(getCachedMember(), null);
    assert.equal(getCachedXp(), undefined);
  });

  await t.test("unmounted and replaced member XP cannot contaminate B or its remount", async (caseTest) => {
    const replies = Array.from({ length: 2 }, () => Promise.withResolvers());
    let index = 0;
    caseTest.mock.method(globalThis, "fetch", () => replies[index++].promise);
    setCachedMember(a);
    setCachedXp(100);
    const aMounted = { ...model(), context: { user: a } };
    const aUnmounted = { ...model(), context: { user: a } };
    render(aMounted, useMemberXp);
    const stopMounted = aMounted.effects[0]();
    render(aUnmounted, useMemberXp);
    const stopUnmounted = aUnmounted.effects[0]();
    stopUnmounted();
    assert.equal(index, 1, "concurrent consumers for A share one network request");

    const provider = model();
    const operations = renderProvider(provider).props.value;
    operations.acceptVerifiedMember(operations.beginVerification(), b);
    const bMounted = { ...model(), context: { user: b } };
    assert.equal(render(bMounted, useMemberXp).xp, "—");
    const stopB = bMounted.effects[0]();
    try {
      assert.equal(index, 2, "B starts a separate request before A finishes");
      replies[1].resolve(reply({ totalXp: "0" }));
      await setImmediate();
      assert.equal(render(bMounted, useMemberXp).xp, 0);
      replies[0].resolve(reply({ totalXp: "101" }));
      await setImmediate();
      assert.equal(getCachedXp(), 0);
      assert.equal(render(bMounted, useMemberXp).xp, 0);
      assert.equal(render({ ...model(), context: { user: b } }, useMemberXp).xp, 0);
    } finally {
      stopMounted();
      stopB();
    }
  });

  await t.test("returning to the foreground refreshes only the current tab", (caseTest) => {
    const setItem = caseTest.mock.fn();
    globalThis.window.localStorage = { setItem };
    setCachedMember(a);
    const provider = model();
    assert.equal(renderProvider(provider).props.value.memberDataRevision, 0);
    const stop = provider.effects[1]();
    function setVisibility(visibilityState) {
      document.visibilityState = visibilityState;
      document.dispatchEvent(new Event("visibilitychange"));
    }

    setVisibility("hidden");
    assert.equal(renderProvider(provider).props.value.memberDataRevision, 0);
    setVisibility("visible");
    assert.equal(renderProvider(provider).props.value.memberDataRevision, 1);
    assert.equal(setItem.mock.callCount(), 0);
    stop();
    setVisibility("hidden");
    setVisibility("visible");
    assert.equal(renderProvider(provider).props.value.memberDataRevision, 1);
  });

  await t.test("failed XP refresh keeps the last value; a failed first load shows the placeholder", async (caseTest) => {
    const offline = () => Promise.reject(new TypeError("Failed to fetch"));
    const replies = [() => Promise.resolve(reply({ totalXp: "100" })), offline, offline];
    let index = 0;
    caseTest.mock.method(globalThis, "fetch", () => replies[index++]());
    setCachedMember(a);
    setCachedXp(undefined);
    const mounted = { ...model(), context: { user: a, memberDataRevision: 0 } };
    render(mounted, useMemberXp);
    let stop = mounted.effects[0]();
    try {
      await setImmediate();
      assert.equal(render(mounted, useMemberXp).xp, 100);

      // RequireMember 要求更新會員資料：revision 改變後 effect 重新執行，這次讀取失敗
      stop();
      mounted.context = { ...mounted.context, memberDataRevision: 1 };
      render(mounted, useMemberXp);
      stop = mounted.effects[0]();
      await setImmediate();
      assert.equal(index, 2, "revision change triggers a refresh");
      assert.equal(render(mounted, useMemberXp).xp, 100);
      assert.equal(getCachedXp(), 100);
    } finally {
      stop();
    }

    setCachedXp(undefined);
    const firstLoad = { ...model(), context: { user: a, memberDataRevision: 0 } };
    assert.equal(render(firstLoad, useMemberXp).xp, "—");
    const stopFirstLoad = firstLoad.effects[0]();
    try {
      await setImmediate();
      assert.equal(render(firstLoad, useMemberXp).xp, "—");
      assert.equal(getCachedXp(), null);
    } finally {
      stopFirstLoad();
    }
  });
});
