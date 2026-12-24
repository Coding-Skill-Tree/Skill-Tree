const RETURN_KEY_PREFIX = "skill-map:quiz-return:";

function returnKey(memberId) {
  return RETURN_KEY_PREFIX + memberId;
}

export function rememberSkillMapReturn(memberId, skillId, storage) {
  if (memberId == null) return;
  try {
    (storage ?? globalThis.sessionStorage)?.setItem(returnKey(memberId), skillId);
  } catch {
    // Learning can continue even if the browser blocks session storage.
  }
}

export function resolveSkillMapSelection(nodes, search, memberId, storage) {
  const requestedCategory = new URLSearchParams(search).get("category");
  if (requestedCategory !== null) {
    return nodes.find((node) => node.categoryId === requestedCategory)?.skillId ?? null;
  }
  if (memberId == null) return null;

  try {
    const rememberedId = (storage ?? globalThis.sessionStorage)?.getItem(returnKey(memberId));
    return nodes.find((node) => node.skillId === rememberedId)?.skillId ?? null;
  } catch {
    return null;
  }
}

export function clearSkillMapReturn(memberId, storage) {
  if (memberId == null) return;
  try {
    (storage ?? globalThis.sessionStorage)?.removeItem(returnKey(memberId));
  } catch {
    // A blocked storage operation must not interrupt the skill map.
  }
}
