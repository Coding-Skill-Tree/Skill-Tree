const CACHE_KEY = "skill-tree.admin-question-list.v1";
const OPTIONS_CACHE_KEY = "skill-tree.admin-question-options.v1";
const CACHE_MAX_AGE_MS = 30 * 60 * 1000;

function readFreshCache(key) {
  try {
    const cached = JSON.parse(window.sessionStorage.getItem(key) || "null");
    if (!cached || Date.now() - cached.savedAt > CACHE_MAX_AGE_MS) return null;
    return cached;
  } catch {
    return null;
  }
}

export function readAdminQuestionListCache(searchKey) {
  const cached = readFreshCache(CACHE_KEY);
  return cached?.searchKey === searchKey ? cached.data : null;
}

export function readAdminQuestionOptionsCache() {
  return readFreshCache(OPTIONS_CACHE_KEY)?.data ?? null;
}

export function saveAdminQuestionListCache(searchKey, data) {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ searchKey, data, savedAt: Date.now() }));
  } catch {
    // Private browsing or storage limits should not block question browsing.
  }
}

export function saveAdminQuestionOptionsCache(data) {
  try {
    window.sessionStorage.setItem(OPTIONS_CACHE_KEY, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // Private browsing or storage limits should not block question browsing.
  }
}

export function clearAdminQuestionListCache() {
  try {
    window.sessionStorage.removeItem(CACHE_KEY);
  } catch {
    // The next list visit will fetch the current data if storage is unavailable.
  }
}
