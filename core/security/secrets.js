// @ts-check
import { ConfigError } from '../services/errors.js';

/**
 * Anything prefixed VITE_ is bundled into the browser. These names suggest a server-side secret.
 * The Supabase anon key is public by design and is allowed.
 */
const SUSPICIOUS =
  /(service[-_]?role|secret|private[-_]?key|password|client[-_]?secret|webhook[-_]?secret)/i;

/** @param {Record<string, any>} env @returns {string[]} names of exposed variables */
export function findExposedSecrets(env) {
  return Object.keys(env).filter(
    (key) => key.startsWith('VITE_') && SUSPICIOUS.test(key) && String(env[key] ?? '').length > 0,
  );
}

/** Throws if a server-side secret appears to be shipped to the browser. */
export function assertNoClientSecrets(env) {
  const exposed = findExposedSecrets(env);
  if (exposed.length > 0) {
    throw new ConfigError(
      `Server-side secrets must not use the VITE_ prefix (they are public in the browser bundle): ${exposed.join(', ')}. Move them to Cloudflare Workers secrets.`,
      { details: exposed },
    );
  }
}
