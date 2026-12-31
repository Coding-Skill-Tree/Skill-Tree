import { apiRequest } from "./api";

export function listAdminTeam() {
  return apiRequest("/admin/team");
}

export function listAdminTeamInvites() {
  return apiRequest("/admin/team/invites");
}

export function createAdminTeamInvite(invite) {
  return apiRequest("/admin/team/invites", {
    method: "POST",
    body: JSON.stringify(invite),
  });
}

export function revokeAdminTeamInvite(inviteId) {
  return apiRequest(`/admin/team/invites/${encodeURIComponent(inviteId)}/revoke`, { method: "POST" });
}

export function setAdminTeamDisabled(accountId, disabled) {
  return apiRequest(`/admin/team/${encodeURIComponent(accountId)}`, {
    method: "PATCH",
    body: JSON.stringify({ disabled }),
  });
}

export function setAdminTeamRole(accountId, role) {
  return apiRequest(`/admin/team/${encodeURIComponent(accountId)}`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export function deleteAdminTeamAccount(accountId) {
  return apiRequest(`/admin/team/${encodeURIComponent(accountId)}`, { method: "DELETE" });
}
