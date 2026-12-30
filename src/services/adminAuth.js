import { apiRequest } from "./api";

export function getCurrentAdmin() {
  return apiRequest("/admin/me");
}

export function loginAdmin(credentials) {
  return apiRequest("/admin/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function logoutAdmin() {
  return apiRequest("/admin/auth/logout", { method: "POST" });
}

export function getAdminInvite(token) {
  const query = new URLSearchParams({ token });
  return apiRequest(`/admin/team/invites/accept?${query.toString()}`);
}

export function acceptAdminInvite(credentials) {
  return apiRequest("/admin/team/invites/accept", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}
