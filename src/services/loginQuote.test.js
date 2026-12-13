import test from "node:test";
import assert from "node:assert/strict";
import { QUOTES, getLoginQuote, pickNextIndex, resetLoginQuote } from "./loginQuote.js";

function fakeStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

test("共有五組標語，彼此不重複", () => {
  assert.equal(QUOTES.length, 5);
  assert.equal(new Set(QUOTES).size, 5);
});

test("pickNextIndex 不會挑到上一句，且五句都有機會出現", () => {
  for (let last = 0; last < 5; last += 1) {
    const seen = new Set();
    for (let step = 0; step < 100; step += 1) {
      const index = pickNextIndex(5, last, () => step / 100);
      assert.notEqual(index, last);
      assert.ok(index >= 0 && index < 5);
      seen.add(index);
    }
    assert.equal(seen.size, 4);
  }
  assert.equal(new Set(Array.from({ length: 100 }, (_, i) => pickNextIndex(5, null, () => i / 100))).size, 5);
});

test("pickNextIndex 遇到 random 剛好是 1 或沒有上一句也不會超出範圍", () => {
  assert.equal(pickNextIndex(5, 4, () => 0.9999999), 3);
  assert.equal(pickNextIndex(5, null, () => 0.9999999), 4);
  assert.equal(pickNextIndex(1, 0), 0);
});

test("同一次登入期間顯示同一句，登入或登出後換一句", () => {
  const sessionStore = fakeStorage();
  const localStore = fakeStorage();
  const randoms = [0.0, 0.0];
  const random = () => randoms.shift() ?? 0;

  const first = getLoginQuote({ sessionStore, localStore, random });
  assert.equal(getLoginQuote({ sessionStore, localStore, random }), first);
  assert.equal(getLoginQuote({ sessionStore, localStore, random }), first);

  resetLoginQuote(sessionStore);
  const second = getLoginQuote({ sessionStore, localStore, random });
  assert.notEqual(second, first);
});

test("儲存空間不能用時不會丟錯，仍回傳一句標語", () => {
  const broken = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
    removeItem() {
      throw new Error("blocked");
    },
  };
  assert.ok(QUOTES.includes(getLoginQuote({ sessionStore: broken, localStore: broken })));
  assert.doesNotThrow(() => resetLoginQuote(broken));
});
