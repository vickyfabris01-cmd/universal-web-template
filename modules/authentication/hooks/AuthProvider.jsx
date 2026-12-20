import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured } from '@core/database';
import { logger } from '@core/logging';
import { AccessProvider } from '@core/routing';
import { createAuthService } from '../services/authService.js';

const log = logger.child({ module: 'authentication' });
const AuthContext = createContext(null);

function checkConfigured() {
  try {
    return isSupabaseConfigured();
  } catch {
    return false;
  }
}

/**
 * Holds the session and feeds the core's access context (who is signed in), so route guards work.
 * Pass `service` to replace the Supabase-backed service (tests, other backends).
 */
export function AuthProvider({ children, service }) {
  const configured = service ? true : checkConfigured();
  const auth = useMemo(
    () => service ?? (configured ? createAuthService() : null),
    [service, configured],
  );
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState(auth ? 'loading' : 'ready');
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (!auth) return undefined;
    let active = true;
    auth
      .getSession()
      .then((s) => active && setSession(s))
      .catch((error) => log.warn('could not read session', { message: error.message }))
      .finally(() => active && setStatus('ready'));
    const unsubscribe = auth.onChange((event, next) => {
      if (!active) return;
      setSession(next ?? null);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
      setStatus('ready');
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [auth]);

  const requireService = useCallback(() => {
    if (!auth) throw new Error('Sign-in is not configured. Add your Supabase details to .env.');
    return auth;
  }, [auth]);

  const api = useMemo(
    () => ({
      signIn: (c) => requireService().signIn(c),
      signUp: (i) => requireService().signUp(i),
      signOut: () => requireService().signOut(),
      sendPasswordReset: (e) => requireService().sendPasswordReset(e),
      updatePassword: async (p) => {
        await requireService().updatePassword(p);
        setRecovery(false);
      },
      resendVerification: (e) => requireService().resendVerification(e),
    }),
    [requireService],
  );

  const user = session?.user ?? null;
  const value = useMemo(
    () => ({
      ...api,
      user,
      session,
      status,
      configured,
      recovery,
      isAuthenticated: Boolean(session),
    }),
    [api, user, session, status, configured, recovery],
  );
  const access = useMemo(
    () => ({ status, user, isAuthenticated: Boolean(session) }),
    [status, user, session],
  );

  return (
    <AuthContext.Provider value={value}>
      <AccessProvider value={access}>{children}</AccessProvider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}
