export function observeDashboardSession({ document, window, getMe, onPending, onMember, onError }) {
  let pageActive = true;
  let visible = false;
  let generation = 0;
  let checking = false;

  async function checkSession() {
    if (checking || !visible) return;
    checking = true;
    const started = generation;

    try {
      // Let effect cleanup or a visibility change cancel a check before it starts.
      await Promise.resolve();
      if (generation !== started) return;
      const member = await getMe();
      if (generation === started) onMember(member);
    } catch (error) {
      if (generation === started) onError(error);
    } finally {
      checking = false;
      // A later visit needs its own check, using the session cookie at that time.
      if (generation !== started) void checkSession();
    }
  }

  function syncVisibility() {
    const nextVisible = pageActive && document.visibilityState === "visible";
    if (nextVisible === visible) return;
    visible = nextVisible;
    generation += 1;
    onPending();
    void checkSession();
  }

  function hidePage() {
    pageActive = false;
    syncVisibility();
  }

  function showPage() {
    pageActive = true;
    syncVisibility();
  }

  document.addEventListener("visibilitychange", syncVisibility);
  window.addEventListener("pagehide", hidePage);
  window.addEventListener("pageshow", showPage);
  syncVisibility();

  return () => {
    visible = false;
    generation += 1;
    document.removeEventListener("visibilitychange", syncVisibility);
    window.removeEventListener("pagehide", hidePage);
    window.removeEventListener("pageshow", showPage);
  };
}
