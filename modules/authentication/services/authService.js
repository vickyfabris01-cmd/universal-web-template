// @ts-check
import { getSupabase } from '@core/database';
import { AuthError, toAuthError } from './errors.js';

/**
 * Thin wrapper over Supabase Auth. It adds friendly errors and handles the awkward cases
 * (duplicate sign-ups, redirect URLs). UI code calls this, never supabase.auth directly.
 *
 * @param {{getClient?: () => any, origin?: () => string}} [options]
 */
export function createAuthService({
  getClient = getSupabase,
  origin = () => window.location.origin,
} = {}) {
  const auth = () => getClient().auth;

  /** Runs an auth call and converts failures. @template T @param {() => Promise<{data: T, error: any}>} fn */
  async function call(fn) {
    let result;
    try {
      result = await fn();
    } catch (e) {
      throw toAuthError(e);
    }
    if (result.error) throw toAuthError(result.error);
    return result.data;
  }

  return {
    /** @param {{email: string, password: string}} credentials */
    async signIn({ email, password }) {
      const data = await call(() => auth().signInWithPassword({ email: email.trim(), password }));
      return { user: data.user, session: data.session };
    },

    /**
     * @param {{email: string, password: string, fullName?: string}} input
     * @returns {Promise<{user: any, session: any, needsEmailVerification: boolean}>}
     */
    async signUp({ email, password, fullName }) {
      const data = await call(() =>
        auth().signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName?.trim() ?? '' },
            emailRedirectTo: `${origin()}/login`,
          },
        }),
      );
      // For an address that is already registered, Supabase answers with a user that has no identities.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new AuthError('User already registered', { kind: 'already_registered' });
      }
      return { user: data.user, session: data.session, needsEmailVerification: !data.session };
    },

    async signOut() {
      const { error } = await auth().signOut();
      if (error) throw toAuthError(error);
    },

    /** @param {string} email */
    async sendPasswordReset(email) {
      await call(() =>
        auth().resetPasswordForEmail(email.trim(), { redirectTo: `${origin()}/reset-password` }),
      );
    },

    /** Sets a new password for the signed-in (or recovering) user. @param {string} password */
    async updatePassword(password) {
      await call(() => auth().updateUser({ password }));
    },

    /** @param {string} email */
    async resendVerification(email) {
      await call(() =>
        auth().resend({
          type: 'signup',
          email: email.trim(),
          options: { emailRedirectTo: `${origin()}/login` },
        }),
      );
    },

    async getSession() {
      const data = await call(() => auth().getSession());
      return data.session;
    },

    /**
     * Subscribes to sign-in, sign-out and password-recovery events.
     * @param {(event: string, session: any) => void} callback @returns {() => void} unsubscribe
     */
    onChange(callback) {
      const { data } = auth().onAuthStateChange(callback);
      return () => data.subscription.unsubscribe();
    },
  };
}
