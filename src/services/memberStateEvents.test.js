import assert from "node:assert/strict";
import { test } from "node:test";
import {
  notifyMemberStateUpdated,
  subscribeToMemberStateUpdated,
} from "./memberStateEvents.js";

test("notifies current pages and broadcasts a storage signal for other tabs", () => {
  const previousWindow = globalThis.window;
  const target = new EventTarget();
  const writes = [];
  target.localStorage = {
    setItem(key, value) {
      writes.push({ key, value });
    },
  };
  globalThis.window = target;

  try {
    let updates = 0;
    const unsubscribe = subscribeToMemberStateUpdated(() => { updates += 1; });
    notifyMemberStateUpdated();
    assert.equal(updates, 1);
    assert.equal(writes.length, 1);

    const storageEvent = new Event("storage");
    Object.defineProperty(storageEvent, "key", { value: writes[0].key });
    target.dispatchEvent(storageEvent);
    assert.equal(updates, 2);

    unsubscribe();
    notifyMemberStateUpdated();
    assert.equal(updates, 2);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
