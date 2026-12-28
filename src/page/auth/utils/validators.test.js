import test from "node:test";
import assert from "node:assert/strict";
import { MESSAGES, normalizeEmail, validateConfirm, validateEmail, validatePassword } from "./validators.js";

test("合法密碼回傳空字串", () => {
  assert.equal(validatePassword("abc12345"), "");
});

test("密碼缺少數字、缺少字母、太短或含符號都回傳密碼訊息", () => {
  for (const value of ["abcdefgh", "12345678", "abc1234", "abc12345!", "a1".repeat(13)]) {
    assert.equal(validatePassword(value), MESSAGES.password, value);
  }
});

test("確認密碼不一致回傳不一致訊息，一致回傳空字串", () => {
  assert.equal(validateConfirm("abc12345", "abc12346"), "兩次輸入的密碼不一致");
  assert.equal(validateConfirm("abc12345", "abc12345"), "");
});

test("normalizeEmail 去除前後空白並轉小寫", () => {
  assert.equal(normalizeEmail("  A@b.co "), "a@b.co");
});

test("validateEmail：不合法回傳訊息，合法（含大小寫與空白）回傳空字串", () => {
  assert.equal(validateEmail("not-an-email"), "請輸入有效的 Email");
  assert.equal(validateEmail(""), "請輸入有效的 Email");
  assert.equal(validateEmail("a@b"), "請輸入有效的 Email");
  assert.equal(validateEmail("test@23.23"), "請輸入有效的 Email");
  assert.equal(validateEmail("a@-bad.example"), "請輸入有效的 Email");
  assert.equal(validateEmail(`${"a".repeat(100)}@b.co`), "請輸入有效的 Email");
  assert.equal(validateEmail("  A@b.co "), "");
});
