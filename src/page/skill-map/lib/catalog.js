import { ApiRequestError, apiRequest } from "../../../services/api.js";

export function getSkillCatalogErrorMessage(error) {
  if (error instanceof ApiRequestError) {
    if (error.status >= 500) {
      return "技能資料服務暫時無法使用，請稍後再試。";
    }
    if (error.code === "INVALID_RESPONSE") {
      return "技能資料服務回應格式有誤，請稍後再試。";
    }
    return "無法取得技能資料，請稍後再試。";
  }
  if (error instanceof TypeError) {
    return "無法連接技能資料服務，請確認網路連線後重試。";
  }
  return "技能資料格式有誤，請稍後再試。";
}

export async function loadSkillCatalog(signal) {
  const catalog = await apiRequest("/skills", { signal });
  if (
    !catalog ||
    !["string", "number"].includes(typeof catalog.catalogVersion) ||
    !Array.isArray(catalog.categories) ||
    !Array.isArray(catalog.skills) ||
    !catalog.categories.every(
      (category) => category && typeof category.id === "string" && typeof category.name === "string",
    ) ||
    !catalog.skills.every(
      (skill) => skill && typeof skill.skillId === "string" && skill.skillId.length > 0,
    )
  ) {
    throw new Error("技能目錄格式錯誤");
  }
  return catalog;
}
