import assert from "node:assert/strict";
import test from "node:test";
import { remainingSeconds, startCooldown } from "./resendCooldown.js";

test("resend cooldown", (t) => {
  const store = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  t.after(() => delete globalThis.sessionStorage);
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });

  assert.equal(remainingSeconds(), 0, "沒有紀錄就不倒數");

  startCooldown("a@example.com");
  assert.equal(remainingSeconds(), 60);

  t.mock.timers.tick(20_000);
  startCooldown("a@example.com");
  assert.equal(remainingSeconds(), 40, "同一個 Email 冷卻中不重新計時");

  startCooldown("b@example.com");
  assert.equal(remainingSeconds(), 60, "換 Email 重新計時");

  t.mock.timers.tick(61_000);
  assert.equal(remainingSeconds(), 0);
});
