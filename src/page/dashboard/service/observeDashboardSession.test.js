import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { observeDashboardSession } from "./observeDashboardSession.js";

function setup(t, visibilityState = "visible") {
  const document = Object.assign(new EventTarget(), { visibilityState });
  const window = new EventTarget();
  const checks = [];
  const states = [];
  const stop = observeDashboardSession({
    document,
    window,
    getMe: () => {
      const check = Promise.withResolvers();
      checks.push(check);
      return check.promise;
    },
    onPending: () => states.push("checking"),
    onMember: (member) => states.push(member.userId),
    onError: (error) => states.push(error.status),
  });
  t.after(stop);

  function setVisibility(value) {
    document.visibilityState = value;
    document.dispatchEvent(new Event("visibilitychange"));
  }

  return { window, checks, states, stop, setVisibility };
}

test("checks the current session on entry and invalidates it before reentry after logout", async (t) => {
  const { checks, states, setVisibility } = setup(t);
  await setImmediate();
  assert.equal(checks.length, 1);
  checks[0].resolve({ userId: "A" });
  await setImmediate();
  assert.deepEqual(states, ["checking", "A"]);

  setVisibility("hidden");
  assert.equal(states.at(-1), "checking");
  setVisibility("visible");
  await setImmediate();
  assert.equal(checks.length, 2);
  assert.equal(states.at(-1), "checking");
  checks[1].reject({ status: 401 });
  await setImmediate();
  assert.deepEqual(states, ["checking", "A", "checking", "checking", 401]);
});

test("discards an old session result and checks only the latest foreground visit", async (t) => {
  const { checks, states, setVisibility, window } = setup(t);
  await setImmediate();
  for (let visit = 0; visit < 3; visit += 1) {
    setVisibility("hidden");
    setVisibility("visible");
    setVisibility("visible");
    window.dispatchEvent(new Event("pageshow"));
  }
  await setImmediate();
  assert.equal(checks.length, 1);
  assert.ok(states.every((state) => state === "checking"));

  checks[0].resolve({ userId: "A" });
  await setImmediate();
  assert.equal(checks.length, 2);
  assert.ok(states.every((state) => state === "checking"));
  checks[1].resolve({ userId: "B" });
  await setImmediate();
  assert.deepEqual(states.filter((state) => state !== "checking"), ["B"]);
});

test("revalidates on page restoration and stops listening after cleanup", async (t) => {
  const { checks, states, setVisibility, window, stop } = setup(t, "hidden");
  await setImmediate();
  assert.equal(checks.length, 0);
  setVisibility("visible");
  await setImmediate();
  checks[0].resolve({ userId: "A" });
  await setImmediate();

  window.dispatchEvent(new Event("pagehide"));
  assert.equal(states.at(-1), "checking");
  window.dispatchEvent(new Event("pageshow"));
  setVisibility("visible");
  await setImmediate();
  assert.equal(checks.length, 2);

  stop();
  const before = [...states];
  checks[1].resolve({ userId: "B" });
  setVisibility("hidden");
  setVisibility("visible");
  window.dispatchEvent(new Event("pagehide"));
  window.dispatchEvent(new Event("pageshow"));
  await setImmediate();
  assert.deepEqual(states, before);
  assert.equal(checks.length, 2);
});
