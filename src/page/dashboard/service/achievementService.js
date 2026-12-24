import { apiRequest } from "../../../services/api.js";

export function getMemberAchievements() {
  return apiRequest("/progress/achievements");
}
