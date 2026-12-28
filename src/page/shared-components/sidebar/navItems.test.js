import test from "node:test";
import assert from "node:assert/strict";
import { NAV_ITEMS } from "./navItems.js";

test("導覽只有技能地圖、學習儀錶板、個人檔案，依序排列", () => {
  assert.deepEqual(NAV_ITEMS, [
    { key: "map", label: "技能地圖", href: "/skillmap" },
    { key: "dashboard", label: "學習儀錶板", href: "/dashboard" },
    { key: "user", label: "個人檔案", href: "/profile" },
  ]);
});
