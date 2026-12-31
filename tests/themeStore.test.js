import test from 'node:test';
import assert from 'node:assert/strict';
import { createThemeStore } from '../src/utils/themeStore.js';

function browser({ dark = false, saved, legacy = 'false', blocked = false } = {}) {
  const storage = new Map([['modoOscuro', legacy]]);
  if (saved) storage.set('preferenciaTema', saved);
  const classes = new Set();
  const mediaListeners = new Set();
  const windowListeners = new Map();
  const media = { matches:dark, addEventListener:(_, fn) => mediaListeners.add(fn), removeEventListener:(_, fn) => mediaListeners.delete(fn) };
  const target = {
    localStorage:{ getItem(key) { if (blocked) throw Error('Storage unavailable'); return storage.get(key) ?? null; },
      setItem(key, value) { if (blocked) throw Error('Storage unavailable'); storage.set(key, value); } },
    document:{ body:{ classList:{ toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); } } }, documentElement:{ style:{} } },
    matchMedia:() => media,
    addEventListener:(name, fn) => windowListeners.set(name, fn),
    removeEventListener:(name) => windowListeners.delete(name),
  };
  return { target, storage, classes, mediaListeners, windowListeners,
    system(dark) { media.matches = dark; mediaListeners.forEach((fn) => fn()); } };
}

test('login follows the system even when the previous app wrote a default false value', () => {
  const env = browser({ dark:true });
  const store = createThemeStore(env.target);
  assert.deepEqual(store.getSnapshot(), { modoOscuro:true, preferencia:'sistema' });
  assert.ok(env.classes.has('modo-oscuro'));
  assert.equal(env.target.document.documentElement.style.colorScheme, 'dark');
  assert.equal(env.storage.has('preferenciaTema'), false);
});

test('system changes update login and navigation with one shared listener and stable snapshots', () => {
  const env = browser();
  const store = createThemeStore(env.target);
  let changes = 0;
  const stopLogin = store.subscribe(() => changes++);
  const stopNav = store.subscribe(() => changes++);
  assert.equal(env.mediaListeners.size, 1);
  const initial = store.getSnapshot();
  env.system(false);
  assert.equal(store.getSnapshot(), initial);
  env.system(true);
  assert.equal(changes, 2);
  assert.ok(env.classes.has('modo-oscuro'));
  stopNav();
  assert.equal(env.mediaListeners.size, 1);
  stopLogin();
  assert.equal(env.mediaListeners.size, 0);
  assert.ok(env.classes.has('modo-oscuro'), 'Closing the authenticated layout must not clear the login theme');
});

test('explicit choices persist, override system changes and can return to automatic mode', () => {
  const env = browser({ dark:true });
  const store = createThemeStore(env.target);
  const stop = store.subscribe(() => {});
  store.setPreference('claro');
  env.system(false); env.system(true);
  assert.equal(store.getSnapshot().modoOscuro, false);
  assert.equal(createThemeStore(env.target).getSnapshot().preferencia, 'claro');
  store.setPreference('sistema');
  assert.equal(store.getSnapshot().modoOscuro, true);
  env.system(false);
  assert.equal(store.getSnapshot().modoOscuro, false);
  stop();
});

test('preference changes from another tab propagate and invalid values follow the system', () => {
  const env = browser({ dark:false });
  const store = createThemeStore(env.target);
  const stop = store.subscribe(() => {});
  env.storage.set('preferenciaTema', 'oscuro');
  env.windowListeners.get('storage')({ key:'preferenciaTema' });
  assert.equal(store.getSnapshot().modoOscuro, true);
  env.storage.set('preferenciaTema', 'invalid');
  env.windowListeners.get('storage')({ key:'preferenciaTema' });
  assert.equal(store.getSnapshot().modoOscuro, false);
  stop();
});

test('theme detection and manual changes work when browser storage is blocked', () => {
  const env = browser({ dark:true, blocked:true });
  const store = createThemeStore(env.target);
  assert.equal(store.getSnapshot().modoOscuro, true);
  store.setPreference('claro');
  assert.equal(store.getSnapshot().modoOscuro, false);
  const stop = store.subscribe(() => {});
  assert.equal(store.getSnapshot().modoOscuro, false);
  stop();
  assert.doesNotThrow(() => createThemeStore(null));
});
