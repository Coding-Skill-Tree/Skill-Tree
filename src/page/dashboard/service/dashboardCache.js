const CACHE_TTL_MS = 30_000;
const entries = new Map();
let owner;

export function setDashboardCacheOwner(memberId) {
  if (owner === memberId) return;
  owner = memberId;
  entries.clear();
}

export function invalidateDashboardCache() {
  for (const [key, entry] of entries) {
    entries.set(key, { value: entry.value, expiresAt: 0 });
  }
}

export function readDashboardData(memberId, key) {
  return memberId != null && owner === memberId ? entries.get(key)?.value : undefined;
}

export function loadDashboardData(memberId, key, load, { force = false } = {}) {
  if (memberId == null || owner !== memberId) return load();

  const previous = entries.get(key);
  if (previous?.request) return previous.request;
  if (!force && previous?.expiresAt > Date.now()) return Promise.resolve(previous.value);

  const entry = { value: previous?.value, expiresAt: 0 };
  entries.set(key, entry);
  entry.request = Promise.resolve().then(load).then((value) => {
    if (entries.get(key) === entry) {
      entry.value = value;
      entry.expiresAt = Date.now() + CACHE_TTL_MS;
    }
    return value;
  }).finally(() => {
    entry.request = undefined;
  });
  return entry.request;
}
