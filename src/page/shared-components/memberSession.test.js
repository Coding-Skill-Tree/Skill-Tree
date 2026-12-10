import test from "node:test";
import assert from "node:assert/strict";
import { ApiRequestError } from "../../services/api.js";
import { resolveSession, resolveSessionError } from "./memberSession.js";

const member = { username: "測試學員", avatarId: "avatar-02", onboardingCompleted: true };

test("已登入且完成建立角色 → 顯示頁面", () => {
  assert.deepEqual(resolveSession(member), { user: member });
});

test("已登入但還沒建立角色 → 導到建立角色頁", () => {
  assert.deepEqual(resolveSession({ ...member, onboardingCompleted: false }), {
    redirect: "/onboarding",
  });
  assert.deepEqual(resolveSession({ username: "沒有這個欄位" }), { redirect: "/onboarding" });
});

test("後端成功但沒有會員資料 → 當成暫時失敗，不導頁", () => {
  assert.deepEqual(resolveSession(undefined), { error: true });
  assert.deepEqual(resolveSession(null), { error: true });
});

test("401 沒登入 → 導到登入頁，網址不帶參數", () => {
  const result = resolveSessionError(new ApiRequestError(401, { code: "UNAUTHORIZED" }));
  assert.deepEqual(result, { redirect: "/login" });
});

test("5xx、網路錯誤與其他狀態碼 → 載入失敗，不導頁", () => {
  assert.deepEqual(resolveSessionError(new ApiRequestError(500)), { error: true });
  assert.deepEqual(resolveSessionError(new ApiRequestError(503)), { error: true });
  assert.deepEqual(resolveSessionError(new ApiRequestError(403)), { error: true });
  assert.deepEqual(resolveSessionError(new TypeError("Failed to fetch")), { error: true });
  assert.deepEqual(resolveSessionError(undefined), { error: true });
});
