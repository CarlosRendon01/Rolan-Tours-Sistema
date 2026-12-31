import { useSyncExternalStore } from 'react';
import { createThemeStore } from '../utils/themeStore';

const theme = createThemeStore(typeof window === 'undefined' ? null : window);
const serverTheme = { modoOscuro:false, preferencia:'sistema' };
const alternarModoOscuro = () => theme.setPreference(theme.getSnapshot().modoOscuro ? 'claro' : 'oscuro');
const usarTemaSistema = () => theme.setPreference('sistema');

export default function useApplicationTheme() {
  const snapshot = useSyncExternalStore(theme.subscribe, theme.getSnapshot, () => serverTheme);
  return { ...snapshot, alternarModoOscuro, usarTemaSistema };
}
