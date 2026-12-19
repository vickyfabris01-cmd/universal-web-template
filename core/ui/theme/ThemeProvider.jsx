import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { appConfig } from '../../config/app.config.js';
import { paletteToCssVars } from './palette.js';

const ThemeContext = createContext(null);
const MODES = ['light', 'dark', 'system'];

function readStoredMode(key, fallback) {
  try {
    const stored = window.localStorage.getItem(key);
    return MODES.includes(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

function systemPrefersDark() {
  return (
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches
  );
}

/** Applies the brand palette, and the light/dark class, to the document. */
export function ThemeProvider({ config = appConfig, children }) {
  const { theme, brand, features } = config;
  const [mode, setModeState] = useState(() =>
    features.darkMode ? readStoredMode(theme.storageKey, theme.default) : 'light',
  );
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const mql = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mql) return undefined;
    const onChange = () => setSystemDark(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const resolved = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
  }, [resolved]);

  useEffect(() => {
    const vars = paletteToCssVars(brand.primary);
    const root = document.documentElement;
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  }, [brand.primary]);

  const setMode = useCallback(
    (next) => {
      if (!MODES.includes(next)) return;
      setModeState(next);
      try {
        window.localStorage.setItem(theme.storageKey, next);
      } catch {
        /* storage may be unavailable (private mode); the choice still applies for this visit */
      }
    },
    [theme.storageKey],
  );

  const toggle = useCallback(
    () => setMode(resolved === 'dark' ? 'light' : 'dark'),
    [resolved, setMode],
  );

  const value = useMemo(
    () => ({ mode, resolved, setMode, toggle, canToggle: theme.allowToggle && features.darkMode }),
    [mode, resolved, setMode, toggle, theme.allowToggle, features.darkMode],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>.');
  return ctx;
}
