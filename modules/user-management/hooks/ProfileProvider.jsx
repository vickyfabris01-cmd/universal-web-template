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
import { useToast } from '@core/ui';
import { useAuth } from '@modules/authentication';
import { createProfileService } from '../services/profileService.js';

const log = logger.child({ module: 'user-management' });
const ProfileContext = createContext(null);

/**
 * Loads the signed-in user's profile. If the account has been suspended, the person is signed out
 * and told why (the database also bans the login; this makes it immediate on screen).
 */
export function ProfileProvider({ children, service }) {
  const profiles = useMemo(() => service ?? createProfileService(), [service]);
  const { user, isAuthenticated } = useAccess();
  const { signOut } = useAuth();
  const toast = useToast();
  const [state, setState] = useState({ profile: null, status: 'idle', error: null });
  const userId = isAuthenticated ? (user?.id ?? null) : null;
  const signOutRef = useRef(signOut);
  signOutRef.current = signOut;

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const profile = await profiles.getProfile(userId);
      if (profile?.status === 'suspended') {
        toast({
          title: 'Account suspended',
          description: 'Your account has been suspended. Contact an administrator.',
          tone: 'danger',
          duration: 0,
        });
        await signOutRef.current().catch(() => {});
        setState({ profile: null, status: 'idle', error: null });
        return;
      }
      setState({ profile, status: 'ready', error: null });
    } catch (error) {
      log.warn('could not load profile', { message: error.message });
      setState({ profile: null, status: 'error', error });
    }
  }, [profiles, userId, toast]);

  useEffect(() => {
    if (!userId) {
      setState({ profile: null, status: 'idle', error: null });
      return;
    }
    setState((s) => ({ ...s, status: 'loading' }));
    load();
  }, [userId, load]);

  const update = useCallback(
    async (values) => {
      const profile = await profiles.updateProfile(userId, values);
      setState({ profile, status: 'ready', error: null });
      return profile;
    },
    [profiles, userId],
  );

  const value = useMemo(() => ({ ...state, refresh: load, update }), [state, load, update]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

/** @returns {{profile: import('../services/profileService.js').Profile|null, status: 'idle'|'loading'|'ready'|'error', error: any, refresh: () => Promise<void>, update: (values: any) => Promise<any>}} */
export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>.');
  return ctx;
}
