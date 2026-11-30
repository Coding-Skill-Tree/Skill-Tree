// 後台頁面（登入、會員列表、會員詳情）用的真 API。
// 回傳 { status, body }，body 是團隊 API 信封（success／data／error）；網路中斷時會 throw，由呼叫端的 .catch 處理。
// 後台 session 是 HttpOnly 的 admin_sid cookie，由瀏覽器自動帶（credentials: include）。

async function request(path, init = {}) {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`/api${path}`, { ...init, headers, credentials: "include" });
  if (response.status === 204) return { status: 204, body: null };
  let body = null;
  try {
    body = await response.json();
  } catch {
    // 5xx 或代理錯誤可能不是 JSON：status 照給，body 為 null
  }
  return { status: response.status, body };
}

// POST /api/admin/auth/login
export function adminLogin(username, password) {
  return request("/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ username: username.trim(), password }),
  });
}

// POST /api/admin/auth/logout
export function adminLogout() {
  return request("/admin/auth/logout", { method: "POST" });
}

// GET /api/admin/me
export function getAdminMe() {
  return request("/admin/me");
}

// GET /api/admin/members?keyword=&page=
export function getMembers({ keyword = "", page = 1 } = {}) {
  const query = new URLSearchParams();
  if (keyword.trim()) query.set("keyword", keyword.trim());
  query.set("page", String(page));
  return request(`/admin/members?${query.toString()}`);
}

// GET /api/admin/members/:id
export function getMember(id) {
  return request(`/admin/members/${encodeURIComponent(id)}`);
}

// POST /api/admin/members/:id/suspend 與 /restore
export const suspendMember = (id) =>
  request(`/admin/members/${encodeURIComponent(id)}/suspend`, { method: "POST" });
export const restoreMember = (id) =>
  request(`/admin/members/${encodeURIComponent(id)}/restore`, { method: "POST" });
