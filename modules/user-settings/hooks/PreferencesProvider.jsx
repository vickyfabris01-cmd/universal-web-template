import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { logger } from '@core/logging';
import { useAccess } from '@core/routing';
import { useTheme } from '@core/ui';
import { createPreferencesService, defaultPreferences } from '../services/preferencesService.js';

const log = logger.child({ module: 'user-settings' });
const PreferencesContext = createContext(null);

/**
 * Loads the signed-in user's saved preferences, applies their theme, and saves changes
 * (including theme changes made anywhere in the app). Signed-out visitors keep the local theme.
 */
export function PreferencesProvider({ children, service }) {
  const prefsService = useMemo(() => service ?? createPreferencesService(), [service]);
  const { user, isAuthenticated } = useAccess();
  const { mode, setMode } = useTheme();
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [loaded, setLoaded] = useState(false);
  const syncedMode = useRef(mode);
  const latest = useRef(preferences);
  latest.current = preferences;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    if (!userId) {
      setPreferences(defaultPreferences());
      setLoaded(false);
      return undefined;
    }
    let active = true;
    prefsService
      .getPreferences(userId)
      .then((stored) => {
        if (!active) return;
        syncedMode.current = stored.theme ?? modeRef.current;
        setPreferences(stored);
        setLoaded(true);
        if (stored.theme) setMode(stored.theme);
      })
      .catch((error) => log.warn('could not load preferences', { message: error.message }));
    return () => {
      active = false;
    };
  }, [userId, prefsService, setMode]);

  const save = useCallback(
    async (next) => {
      const previous = latest.current;
      setPreferences(next);
      try {
        setPreferences(await prefsService.savePreferences(userId, next));
      } catch (error) {
        setPreferences(previous);
        throw error;
      }
    },
    [prefsService, userId],
  );

  /** Merges a partial change: notifications and settings merge key by key. */
  const update = useCallback(
    (patch) => {
      const current = latest.current;
      const next = {
        theme: patch.theme !== undefined ? patch.theme : current.theme,
        notifications: patch.notifications
          ? Object.fromEntries(
              Object.entries({ ...current.notifications, ...patch.notifications }).map(([k, v]) => [
                k,
                { ...current.notifications[k], ...v },
              ]),
            )
          : current.notifications,
        settings: patch.settings ? { ...current.settings, ...patch.settings } : current.settings,
      };
      return save(next);
    },
    [save],
  );

  // Save when the person changes the theme (for example on the Appearance page).
  useEffect(() => {
    if (!loaded || !userId || mode === syncedMode.current) return;
    syncedMode.current = mode;
    update({ theme: mode }).catch((error) =>
      log.warn('could not save theme', { message: error.message }),
    );
  }, [mode, loaded, userId, update]);

  const value = useMemo(() => ({ preferences, loaded, update }), [preferences, loaded, update]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

/** @returns {{preferences: import('../services/preferencesService.js').Preferences, loaded: boolean, update: (patch: any) => Promise<void>}} */
export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside <PreferencesProvider>.');
  return ctx;
}
