// @ts-check
import { appConfig } from '@core/config';
import { getSupabase } from '@core/database';
import { createHttpClient } from '@core/services';
import {
  createStorage,
  createSupabaseStorageProvider,
  createWorkerStorageProvider,
} from './index.js';

/** @type {ReturnType<typeof createStorage>|null} */
let storage = null;

/**
 * The project's storage, built from appConfig.storage.buckets. "supabase" is always available;
 * "r2" goes through the Cloudflare Worker at VITE_API_BASE_URL. Add providers here for other stores.
 */
export function getStorage() {
  if (!storage) {
    const baseUrl = import.meta.env?.VITE_API_BASE_URL ?? '';
    storage = createStorage(appConfig.storage, {
      supabase: createSupabaseStorageProvider({ getClient: getSupabase }),
      r2: createWorkerStorageProvider({ http: createHttpClient({ baseUrl }) }),
    });
  }
  return storage;
}

/** True when the project mapped a bucket with this name. @param {string} name */
export const hasBucket = (name) => Boolean(appConfig.storage.buckets?.[name]);

/** For tests. */
export function resetStorage() {
  storage = null;
}
