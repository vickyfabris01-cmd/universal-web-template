import { describe, it, expect, vi } from 'vitest';
import { buildUrl, createHttpClient, HttpError, NetworkError } from '@core/services';

const json = (body, init = {}) =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, ...init });

describe('buildUrl', () => {
  it('joins base, path and query', () => {
    expect(buildUrl('https://api.test/', '/items', { page: 2, q: 'a b', skip: undefined })).toBe(
      'https://api.test/items?page=2&q=a+b',
    );
  });
  it('keeps absolute URLs and relative bases', () => {
    expect(buildUrl('/api', 'users')).toBe('/api/users');
    expect(buildUrl('https://a.test', 'https://b.test/x')).toBe('https://b.test/x');
  });
});

describe('createHttpClient', () => {
  it('sends JSON and parses the response', async () => {
    const fetchImpl = vi.fn(async () => json({ ok: true }));
    const http = createHttpClient({
      baseUrl: 'https://api.test',
      fetchImpl,
      getHeaders: () => ({ Authorization: 'Bearer t' }),
    });
    const data = await http.post('/things', { a: 1 });
    expect(data).toEqual({ ok: true });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://api.test/things');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"a":1}');
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.headers.Authorization).toBe('Bearer t');
  });

  it('returns null for 204 responses', async () => {
    const http = createHttpClient({ fetchImpl: async () => new Response(null, { status: 204 }) });
    expect(await http.delete('/x')).toBeNull();
  });

  it('throws HttpError with status and body for failures', async () => {
    const http = createHttpClient({
      fetchImpl: async () => json({ message: 'nope' }, { status: 403 }),
    });
    await expect(http.get('/x')).rejects.toMatchObject({ status: 403, body: { message: 'nope' } });
    await expect(http.get('/x')).rejects.toBeInstanceOf(HttpError);
  });

  it('wraps network failures', async () => {
    const http = createHttpClient({
      fetchImpl: async () => {
        throw new TypeError('failed');
      },
    });
    await expect(http.get('/x')).rejects.toBeInstanceOf(NetworkError);
  });

  it('times out slow requests', async () => {
    const fetchImpl = (_url, init) =>
      new Promise((_, reject) =>
        init.signal.addEventListener('abort', () => reject(new Error('aborted'))),
      );
    const http = createHttpClient({ fetchImpl, timeoutMs: 20 });
    await expect(http.get('/slow')).rejects.toMatchObject({ code: 'timeout' });
  });
});
