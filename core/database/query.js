// @ts-check
import { DatabaseError, toAppError } from '../services/errors.js';
import { logger } from '../logging/logger.js';

const log = logger.child({ area: 'database' });

/** @type {Record<string, import('../services/errors.js').DatabaseErrorKind>} */
const KIND_BY_CODE = {
  23505: 'conflict',
  23503: 'reference',
  23502: 'required',
  42501: 'permission',
  PGRST116: 'not_found',
  PGRST301: 'permission',
};

/** @param {{code?: string, message?: string}} error @param {string} [label] */
export function toDatabaseError(error, label) {
  const kind = KIND_BY_CODE[String(error.code)] ?? 'unknown';
  const prefix = label ? `${label}: ` : '';
  return new DatabaseError(`${prefix}${error.message ?? 'Database error'}`, {
    kind,
    dbCode: error.code,
    cause: error,
  });
}

/**
 * Returns `data` from a Supabase-style `{ data, error }` result, or throws a DatabaseError.
 * @param {{data: any, error: any}} result @param {string} [label]
 */
export function unwrap(result, label) {
  if (result.error) throw toDatabaseError(result.error, label);
  return result.data;
}

/**
 * Runs a query function, unwraps its result and logs failures.
 * @template T
 * @param {string} label  Used in logs, for example "profiles.list".
 * @param {() => Promise<{data: T, error: any}>} fn
 * @returns {Promise<T>}
 */
export async function runQuery(label, fn) {
  try {
    return unwrap(await fn(), label);
  } catch (error) {
    const appError = toAppError(error);
    log.error(`query failed: ${label}`, { code: appError.code, message: appError.message });
    throw appError;
  }
}
