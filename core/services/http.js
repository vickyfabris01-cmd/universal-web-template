// @ts-check
import { HttpError, NetworkError } from './errors.js';

/**
 * @param {string} baseUrl
 * @param {string} path
 * @param {Record<string, string|number|boolean|null|undefined>} [query]
 */
export function buildUrl(baseUrl, path, query) {
  const isAbsolute = /^https?:\/\//i.test(path);
  const joined = isAbsolute
    ? path
    : `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`.replace(/^\/(?=\/)/, '');
  const entries = Object.entries(query ?? {}).filter(([, v]) => v !== undefined && v !== null);
  if (entries.length === 0) return joined;
  const qs = new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
  return `${joined}${joined.includes('?') ? '&' : '?'}${qs}`;
}

/**
 * @typedef {object} HttpClientOptions
 * @property {string} [baseUrl]
 * @property {number} [timeoutMs]
 * @property {() => Record<string,string>|Promise<Record<string,string>>} [getHeaders] Called per request (for auth headers).
 * @property {typeof fetch} [fetchImpl]
 *
 * @typedef {object} RequestOptions
 * @property {any} [body]
 * @property {Record<string, string|number|boolean|null|undefined>} [query]
 * @property {Record<string,string>} [headers]
 * @property {AbortSignal} [signal]
 */

/** @param {HttpClientOptions} [options] */
export function createHttpClient(options = {}) {
  const { baseUrl = '', timeoutMs = 15000, getHeaders, fetchImpl } = options;

  /** @param {string} method @param {string} path @param {RequestOptions} [req] */
  async function request(method, path, req = {}) {
    const doFetch = fetchImpl ?? globalThis.fetch;
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    req.signal?.addEventListener('abort', () => controller.abort());

    const hasBody = req.body !== undefined;
    // FormData, Blob and ArrayBuffer bodies are sent as they are; everything else is JSON.
    const isForm =
      (typeof FormData !== 'undefined' && req.body instanceof FormData) ||
      (typeof Blob !== 'undefined' && req.body instanceof Blob) ||
      req.body instanceof ArrayBuffer;
    const extra = (await getHeaders?.()) ?? {};

    /** @type {Response} */
    let response;
    try {
      response = await doFetch(buildUrl(baseUrl, path, req.query), {
        method,
        headers: {
          Accept: 'application/json',
          ...(hasBody && !isForm ? { 'Content-Type': 'application/json' } : {}),
          ...extra,
          ...req.headers,
        },
        body: hasBody ? (isForm ? req.body : JSON.stringify(req.body)) : undefined,
        signal: controller.signal,
      });
    } catch (cause) {
      throw new NetworkError(timedOut ? 'Request timed out' : 'Network request failed', {
        cause,
        timeout: timedOut,
      });
    } finally {
      clearTimeout(timer);
    }

    const data = await parseBody(response);
    if (!response.ok) throw new HttpError(response.status, data);
    return data;
  }

  return {
    request,
    /** @param {string} path @param {RequestOptions} [o] */
    get: (path, o) => request('GET', path, o),
    /** @param {string} path @param {any} [body] @param {RequestOptions} [o] */
    post: (path, body, o) => request('POST', path, { ...o, body }),
    /** @param {string} path @param {any} [body] @param {RequestOptions} [o] */
    put: (path, body, o) => request('PUT', path, { ...o, body }),
    /** @param {string} path @param {any} [body] @param {RequestOptions} [o] */
    patch: (path, body, o) => request('PATCH', path, { ...o, body }),
    /** @param {string} path @param {RequestOptions} [o] */
    delete: (path, o) => request('DELETE', path, o),
  };
}

/** @param {Response} response */
async function parseBody(response) {
  if (response.status === 204) return null;
  const type = response.headers.get('content-type') ?? '';
  try {
    return type.includes('json') ? await response.json() : await response.text();
  } catch {
    return null;
  }
}
