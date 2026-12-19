// @ts-check
/**
 * Multi-provider storage. A project declares named buckets and maps each to a provider:
 *
 *   storage: { buckets: {
 *     avatars:  { provider: 'supabase', bucket: 'avatars', public: true },
 *     invoices: { provider: 'supabase', bucket: 'invoices' },
 *     media:    { provider: 'r2',       bucket: 'media', public: true },
 *   } }
 *
 * Modules only ever call `storage.get('media')`, never a provider. File records keep the bucket
 * name (see fileRef) so files from different providers live side by side.
 *
 * @typedef {{provider: string, bucket: string, public?: boolean}} BucketConfig
 * @typedef {object} StorageProvider
 * @property {string} name
 * @property {(bucket: BucketConfig, path: string, file: Blob|File|ArrayBuffer, options?: {contentType?: string, upsert?: boolean}) => Promise<{path: string}>} upload
 * @property {(bucket: BucketConfig, path: string, options?: {expiresIn?: number, download?: boolean|string}) => Promise<string>} getUrl
 * @property {(bucket: BucketConfig, paths: string[]) => Promise<void>} remove
 * @property {(bucket: BucketConfig, prefix?: string) => Promise<{name: string, size?: number}[]>} list
 */
import { ConfigError } from '@core/services';
import { sanitizeFilename } from '@core/security';

/** @param {StorageProvider} impl @returns {Readonly<StorageProvider>} */
export function defineStorageProvider(impl) {
  if (!impl || typeof impl.name !== 'string')
    throw new ConfigError('defineStorageProvider: "name" is required.');
  for (const m of ['upload', 'getUrl', 'remove', 'list']) {
    if (typeof (/** @type {any} */ (impl)[m]) !== 'function')
      throw new ConfigError(`Storage provider "${impl.name}" must implement ${m}().`);
  }
  return Object.freeze({ ...impl });
}

/** A storable reference to a file: which bucket and where in it. @param {string} bucket @param {string} path */
export const fileRef = (bucket, path) => ({ bucket, path });

/**
 * Builds a collision-safe object path: "2024/05/<random>-<clean-name>".
 * @param {string} filename @param {Date} [now]
 */
export function buildObjectPath(filename, now = new Date()) {
  const id =
    globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${now.getUTCFullYear()}/${mm}/${id}-${sanitizeFilename(filename)}`;
}

/**
 * @param {{buckets: Record<string, BucketConfig>}} config  usually appConfig.storage
 * @param {Record<string, StorageProvider>} providers        keyed by the names used in the bucket config
 */
export function createStorage(config, providers) {
  for (const [name, bucket] of Object.entries(config.buckets ?? {})) {
    if (!providers[bucket.provider]) {
      throw new ConfigError(
        `Storage bucket "${name}" uses provider "${bucket.provider}", which is not configured. Available: ${Object.keys(providers).join(', ') || 'none'}.`,
      );
    }
  }
  return {
    /** Names of all configured buckets. */
    buckets: () => Object.keys(config.buckets ?? {}),
    /** @param {string} name */
    get(name) {
      const bucket = config.buckets?.[name];
      if (!bucket)
        throw new ConfigError(
          `Unknown storage bucket "${name}". Declare it in appConfig.storage.buckets.`,
        );
      const provider = providers[bucket.provider];
      return {
        name,
        provider: provider.name,
        isPublic: Boolean(bucket.public),
        /** @param {string} path @param {Blob|File|ArrayBuffer} file @param {{contentType?: string, upsert?: boolean}} [options] */
        async upload(path, file, options) {
          const result = await provider.upload(bucket, path, file, options);
          return { ...fileRef(name, result.path) };
        },
        /** @param {string} path @param {{expiresIn?: number, download?: boolean|string}} [options] */
        getUrl: (path, options) => provider.getUrl(bucket, path, options),
        /** @param {string|string[]} paths */
        remove: (paths) => provider.remove(bucket, Array.isArray(paths) ? paths : [paths]),
        /** @param {string} [prefix] */
        list: (prefix) => provider.list(bucket, prefix),
      };
    },
  };
}

/** Supabase Storage. Private buckets return signed URLs. @param {{getClient: () => any}} options */
export function createSupabaseStorageProvider({ getClient }) {
  return defineStorageProvider({
    name: 'supabase',
    async upload(bucket, path, file, options = {}) {
      const { data, error } = await getClient()
        .storage.from(bucket.bucket)
        .upload(path, file, { contentType: options.contentType, upsert: options.upsert ?? false });
      if (error) throw error;
      return { path: data.path };
    },
    async getUrl(bucket, path, options = {}) {
      const store = getClient().storage.from(bucket.bucket);
      if (bucket.public)
        return store.getPublicUrl(
          path,
          options.download ? { download: options.download } : undefined,
        ).data.publicUrl;
      const { data, error } = await store.createSignedUrl(
        path,
        options.expiresIn ?? 3600,
        options.download ? { download: options.download } : undefined,
      );
      if (error) throw error;
      return data.signedUrl;
    },
    async remove(bucket, paths) {
      const { error } = await getClient().storage.from(bucket.bucket).remove(paths);
      if (error) throw error;
    },
    async list(bucket, prefix = '') {
      const { data, error } = await getClient().storage.from(bucket.bucket).list(prefix);
      if (error) throw error;
      return data.map((/** @type {any} */ f) => ({ name: f.name, size: f.metadata?.size }));
    },
  });
}

/**
 * Cloudflare R2 (or any S3-style store) through a Worker that holds the credentials.
 * Expected Worker endpoints under {basePath}/{bucket}:
 *   PUT /object?path=...   body = file       -> { path }
 *   GET /url?path=...&expiresIn=...          -> { url }
 *   POST /remove           { paths }         -> 204
 *   GET /list?prefix=...                     -> { items: [{ name, size }] }
 * @param {{http: {get: Function, post: Function, request: Function}, name?: string, basePath?: string}} options
 */
export function createWorkerStorageProvider({ http, name = 'r2', basePath = '/api/storage' }) {
  return defineStorageProvider({
    name,
    upload: (bucket, path, file, options = {}) =>
      http.request('PUT', `${basePath}/${bucket.bucket}/object`, {
        query: { path, upsert: options.upsert ? 'true' : undefined },
        body: file instanceof Blob ? file : new Blob([file]),
        headers: options.contentType ? { 'Content-Type': options.contentType } : undefined,
      }),
    async getUrl(bucket, path, options = {}) {
      const res = await http.get(`${basePath}/${bucket.bucket}/url`, {
        query: {
          path,
          expiresIn: options.expiresIn,
          download: options.download ? String(options.download) : undefined,
        },
      });
      return res.url;
    },
    async remove(bucket, paths) {
      await http.post(`${basePath}/${bucket.bucket}/remove`, { paths });
    },
    async list(bucket, prefix = '') {
      const res = await http.get(`${basePath}/${bucket.bucket}/list`, { query: { prefix } });
      return res.items;
    },
  });
}

/** In-memory provider for development and tests. */
export function createMemoryStorageProvider(name = 'memory') {
  /** @type {Map<string, {file: any, options: any}>} */
  const objects = new Map();
  const key = (/** @type {BucketConfig} */ b, /** @type {string} */ p) => `${b.bucket}/${p}`;
  const provider = defineStorageProvider({
    name,
    async upload(bucket, path, file, options = {}) {
      if (!options.upsert && objects.has(key(bucket, path)))
        throw new ConfigError(`File already exists: ${path}`);
      objects.set(key(bucket, path), { file, options });
      return { path };
    },
    async getUrl(bucket, path) {
      return `memory://${key(bucket, path)}`;
    },
    async remove(bucket, paths) {
      for (const p of paths) objects.delete(key(bucket, p));
    },
    async list(bucket, prefix = '') {
      const start = key(bucket, prefix);
      return [...objects.keys()]
        .filter((k) => k.startsWith(start))
        .map((k) => ({ name: k.slice(bucket.bucket.length + 1) }));
    },
  });
  return Object.freeze({ ...provider, objects });
}
