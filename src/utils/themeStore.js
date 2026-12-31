const PREFERENCE_KEY = 'preferenciaTema';
const preferences = ['sistema', 'claro', 'oscuro'];

/** One theme for the login and authenticated navigation. */
export function createThemeStore(target) {
  const listeners = new Set();
  let media;
  try { media = target?.matchMedia?.('(prefers-color-scheme: dark)'); } catch { /* Browser without media queries. */ }
  const readPreference = (fallback = 'sistema') => {
    try {
      const saved = target?.localStorage.getItem(PREFERENCE_KEY);
      return preferences.includes(saved) ? saved : 'sistema';
    } catch { return fallback; }
  };
  // The old modoOscuro key was written on every mount, even without a user choice.
  // Only an explicit preference overrides automatic system detection now.
  let preference = readPreference();
  let snapshot;
  const refresh = () => {
    const modoOscuro = preference === 'oscuro' || (preference === 'sistema' && Boolean(media?.matches));
    const doc = target?.document;
    doc?.body?.classList.toggle('modo-oscuro', modoOscuro);
    if (doc?.documentElement) doc.documentElement.style.colorScheme = modoOscuro ? 'dark' : 'light';
    try { target?.localStorage.setItem('modoOscuro', String(modoOscuro)); } catch { /* Theme still works without storage. */ }
    if (snapshot?.modoOscuro === modoOscuro && snapshot?.preferencia === preference) return;
    snapshot = { modoOscuro, preferencia:preference };
    listeners.forEach((notify) => notify());
  };
  const storageChanged = (event) => {
    if (event.key !== PREFERENCE_KEY && event.key !== null) return;
    preference = readPreference();
    refresh();
  };
  refresh();
  return {
    getSnapshot: () => snapshot,
    subscribe(notify) {
      listeners.add(notify);
      if (listeners.size === 1) {
        if (media?.addEventListener) media.addEventListener('change', refresh);
        else media?.addListener?.(refresh);
        target?.addEventListener('storage', storageChanged);
        preference = readPreference(preference);
        refresh();
      }
      return () => {
        listeners.delete(notify);
        if (!listeners.size) {
          if (media?.removeEventListener) media.removeEventListener('change', refresh);
          else media?.removeListener?.(refresh);
          target?.removeEventListener('storage', storageChanged);
        }
      };
    },
    setPreference(value) {
      if (!preferences.includes(value)) return;
      preference = value;
      try { target?.localStorage.setItem(PREFERENCE_KEY, value); } catch { /* Keep the choice in memory. */ }
      refresh();
    },
  };
}
