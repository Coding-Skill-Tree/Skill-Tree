import { apiRequest } from "./api";
export function getMemberProgress() {
  return apiRequest("/progress");
}

export function getMemberLearningHistory(params = {}) {
  // 呼叫 GET /api/progress/history
  const validParams = Object.entries(params).filter(
    ([key, value]) => value !== undefined && value !== null,
  );

  const queryString = new URLSearchParams(validParams);
  const path = "/progress/history";

  if (validParams.length === 0) {
    return apiRequest(path);
  }

  return apiRequest(`${path}?${queryString}`);
}
