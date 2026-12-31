import { apiRequest } from "./api.js";

export function getNotifications() {
  return apiRequest("/notifications");
}

export function markNotificationRead(notificationId) {
  return apiRequest(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: "PATCH",
  });
}

export function clearNotifications() {
  return apiRequest("/notifications", { method: "DELETE" });
}
