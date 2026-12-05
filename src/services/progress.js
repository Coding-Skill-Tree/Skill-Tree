import { apiRequest } from "./api";
export function getMemberProgress() {
  return apiRequest("/progress");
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
