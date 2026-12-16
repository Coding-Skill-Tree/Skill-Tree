import { apiRequest } from "./api.js";
export function getMemberProgress({ signal } = {}) {
  return apiRequest("/progress", { signal });
}

export function getMemberHistory(skillId, limit = 10, cursor = null) {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (skillId) {
    params.set("skillId", String(skillId));
  }
  if (cursor) {
    params.set("cursor", String(cursor));
  }
  const path = `/progress/history?${params.toString()}`;
  return apiRequest(path);
  }

export function getMemberLearningHistory(params = {}) {
  // 呼叫 GET /api/progress/history
  const validParams = Object.entries(params).filter(
    ([_key, value]) => value !== undefined && value !== null,
  );

  const queryString = new URLSearchParams(validParams);
  const path = "/progress/history";

  if (validParams.length === 0) {
    return apiRequest(path);
  }

  return apiRequest(`${path}?${queryString}`);
}
