import test from "node:test";
import assert from "node:assert/strict";
import { ApiRequestError } from "../../../services/api.js";
import { GENERIC_AUTH_ERROR, getGoogleErrorMessage } from "./googleSignInErrors.js";

test("清單內的錯誤碼顯示伺服器訊息", () => {
  for (const code of ["ACCOUNT_SUSPENDED", "GOOGLE_ACCOUNT_MISMATCH", "GOOGLE_EMAIL_UNVERIFIED", "INVALID_GOOGLE_CREDENTIAL", "RATE_LIMITED"]) {
    const error = new ApiRequestError(400, { code, message: `server ${code}` });
    assert.equal(getGoogleErrorMessage(error), `server ${code}`);
  }
});

test("其他錯誤碼、非 API 錯誤都顯示通用訊息", () => {
  assert.equal(getGoogleErrorMessage(new ApiRequestError(500, { code: "INTERNAL", message: "boom" })), GENERIC_AUTH_ERROR);
  assert.equal(getGoogleErrorMessage(new TypeError("network")), GENERIC_AUTH_ERROR);
  assert.equal(GENERIC_AUTH_ERROR, "系統錯誤，請稍後再試。");
});
