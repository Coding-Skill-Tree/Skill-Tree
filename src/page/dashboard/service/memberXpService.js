import { apiRequest } from "../../../services/api.js";

const DECIMAL_INTEGER = /^(0|[1-9][0-9]*)$/u;
const MAX_SAFE_XP = BigInt(Number.MAX_SAFE_INTEGER);

export async function getMemberXp({ request = apiRequest } = {}) {
  const response = await request("/me/xp");
  if (
    typeof response?.totalXp !== "string" ||
    !DECIMAL_INTEGER.test(response.totalXp)
  ) {
    throw new Error("XP 資料格式不正確，請稍後重試。");
  }

  const exactXp = BigInt(response.totalXp);
  if (exactXp > MAX_SAFE_XP) {
    throw new Error("XP 數值超出目前等級計算範圍，請聯絡客服。");
  }
  return Number(exactXp);
}
