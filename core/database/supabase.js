// @ts-check
import { createClient } from '@supabase/supabase-js';
import { getEnv } from '../config/env.js';
import { ConfigError } from '../services/errors.js';

/** @type {any} */
let client = null;

export function isSupabaseConfigured() {
  const env = getEnv();
  return Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY);
}

/** Shared Supabase client (created on first use). Throws ConfigError when not configured. */
export function getSupabase() {
  if (client) return client;
  const env = getEnv();
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
    throw new ConfigError(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.',
    );
  }
  client = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

/** Inject a client (tests, or a project that needs custom options). @param {any} next */
export function setSupabaseClient(next) {
  client = next;
}
