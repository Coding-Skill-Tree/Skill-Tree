const MEMBER_STATE_STORAGE_KEY = "skill-tree-member-state-updated";
const MEMBER_STATE_EVENT = "member-state-updated";

/** Tell mounted pages in this tab and other same-origin tabs to reload member data. */
export function notifyMemberStateUpdated() {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new Event(MEMBER_STATE_EVENT));
  try {
    window.localStorage.setItem(
      MEMBER_STATE_STORAGE_KEY,
      `${Date.now()}-${Math.random()}`,
    );
  } catch {
    // The current tab still receives the event if browser storage is unavailable.
  }
}

/** Subscribe to local updates and storage signals emitted by another app tab. */
export function subscribeToMemberStateUpdated(listener) {
  if (typeof window === "undefined") return () => {};

  const onStorage = (event) => {
    if (event.key === MEMBER_STATE_STORAGE_KEY) listener();
  };

  window.addEventListener(MEMBER_STATE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(MEMBER_STATE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
