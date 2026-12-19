// @ts-check
import { ConfigError } from '../services/errors.js';

/**
 * Environment variable contract. Only VITE_* variables reach the browser.
 * @typedef {{type: 'string'|'url'|'enum', values?: string[], default?: string, required?: boolean}} EnvSpec
 */

/** @type {Record<string, EnvSpec>} */
export const envSchema = {
  VITE_APP_ENV: {
    type: 'enum',
    values: ['development', 'staging', 'production', 'test'],
    default: 'development',
  },
  VITE_APP_URL: { type: 'url' },
  VITE_API_BASE_URL: { type: 'string', default: '' },
  VITE_SUPABASE_URL: { type: 'url' },
  VITE_SUPABASE_ANON_KEY: { type: 'string' },
  VITE_LOG_LEVEL: { type: 'enum', values: ['debug', 'info', 'warn', 'error', 'silent'] },
};

/** Variables that must be provided together or not at all. */
export const envGroups = [
  { name: 'Supabase', keys: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'] },
];

/**
 * @param {Record<string, any>} raw
 * @param {Record<string, EnvSpec>} [schema]
 * @returns {{ok: boolean, values: Record<string, string|undefined>, errors: {key: string, message: string}[]}}
 */
export function validateEnv(raw, schema = envSchema) {
  /** @type {Record<string, string|undefined>} */
  const values = {};
  /** @type {{key: string, message: string}[]} */
  const errors = [];

  for (const [key, spec] of Object.entries(schema)) {
    const input = typeof raw[key] === 'string' ? raw[key].trim() : undefined;
    const value = input === '' || input === undefined ? spec.default : input;

    if (value === undefined) {
      if (spec.required) errors.push({ key, message: `${key} is required.` });
      values[key] = undefined;
      continue;
    }
    if (spec.type === 'url') {
      try {
        const protocol = new URL(value).protocol;
        if (protocol !== 'http:' && protocol !== 'https:') throw new Error('protocol');
      } catch {
        errors.push({ key, message: `${key} must be a valid http(s) URL.` });
      }
    }
    if (spec.type === 'enum' && spec.values && !spec.values.includes(value)) {
      errors.push({ key, message: `${key} must be one of: ${spec.values.join(', ')}.` });
    }
    values[key] = value;
  }

  for (const group of envGroups) {
    const present = group.keys.filter((k) => values[k]);
    if (present.length > 0 && present.length < group.keys.length) {
      const missing = group.keys.filter((k) => !values[k]);
      errors.push({
        key: missing[0],
        message: `${group.name} needs all of ${group.keys.join(', ')}. Missing: ${missing.join(', ')}.`,
      });
    }
  }

  return { ok: errors.length === 0, values, errors };
}

/** Reads and validates the Vite environment (no caching). */
export function loadEnv(raw = import.meta.env) {
  return validateEnv({ ...raw, VITE_APP_ENV: raw.VITE_APP_ENV || raw.MODE });
}

/** @type {Record<string, string|undefined>|null} */
let cached = null;

/** Validated environment values. Throws ConfigError when invalid. */
export function getEnv() {
  if (cached) return cached;
  const result = loadEnv();
  if (!result.ok) {
    throw new ConfigError(
      `Invalid environment configuration:\n- ${result.errors.map((e) => e.message).join('\n- ')}`,
      {
        details: result.errors,
      },
    );
  }
  cached = result.values;
  return cached;
}

/** For tests. */
export function resetEnvCache() {
  cached = null;
}
