import { describe, it, expect, vi } from 'vitest';
import { ConfigError } from '@core/services';
import {
  buildObjectPath,
  createMemoryStorageProvider,
  createStorage,
  createSupabaseStorageProvider,
  createWorkerStorageProvider,
  defineStorageProvider,
  fileRef,
} from '@adapters/storage';

const buckets = {
  avatars: { provider: 'supabase', bucket: 'avatars', public: true },
  invoices: { provider: 'supabase', bucket: 'invoices' },
  media: { provider: 'r2', bucket: 'media', public: true },
};

describe('createStorage', () => {
  it('routes each bucket to its own provider at the same time', async () => {
    const supabase = createMemoryStorageProvider('supabase');
    const r2 = createMemoryStorageProvider('r2');
    const storage = createStorage({ buckets }, { supabase, r2 });
    expect(storage.buckets()).toEqual(['avatars', 'invoices', 'media']);

    const ref1 = await storage.get('avatars').upload('me.png', new Blob(['x']));
    const ref2 = await storage.get('media').upload('2026/hero.jpg', new Blob(['y']));
    expect(ref1).toEqual({ bucket: 'avatars', path: 'me.png' });
    expect(ref2).toEqual({ bucket: 'media', path: '2026/hero.jpg' });
    expect([...supabase.objects.keys()]).toEqual(['avatars/me.png']);
    expect([...r2.objects.keys()]).toEqual(['media/2026/hero.jpg']);
    expect(storage.get('media').provider).toBe('r2');
    expect(storage.get('invoices').isPublic).toBe(false);
    expect(await storage.get('media').getUrl('2026/hero.jpg')).toBe('memory://media/2026/hero.jpg');
    expect(await storage.get('avatars').list()).toEqual([{ name: 'me.png' }]);
    await storage.get('avatars').remove('me.png');
    expect(supabase.objects.size).toBe(0);
  });

  it('fails clearly for unknown buckets and unconfigured providers', () => {
    const storage = createStorage({ buckets: {} }, {});
    expect(() => storage.get('media')).toThrow(/Unknown storage bucket "media"/);
    expect(() =>
      createStorage({ buckets }, { supabase: createMemoryStorageProvider('supabase') }),
    ).toThrow(/uses provider "r2".*Available: supabase/);
  });

  it('does not overwrite files unless asked', async () => {
    const storage = createStorage(
      { buckets: { a: { provider: 'm', bucket: 'a' } } },
      { m: createMemoryStorageProvider('m') },
    );
    await storage.get('a').upload('f', new Blob(['1']));
    await expect(storage.get('a').upload('f', new Blob(['2']))).rejects.toThrow(/already exists/);
    await expect(
      storage.get('a').upload('f', new Blob(['2']), { upsert: true }),
    ).resolves.toBeDefined();
  });

  it('validates provider implementations and builds safe object paths', () => {
    expect(() => defineStorageProvider({ name: 'x', upload() {} })).toThrow(ConfigError);
    expect(fileRef('media', 'a.png')).toEqual({ bucket: 'media', path: 'a.png' });
    const p = buildObjectPath('../../My Photo<1>.png', new Date('2026-03-09T00:00:00Z'));
    expect(p).toMatch(/^2026\/03\/[a-z0-9-]{8}-My Photo1\.png$/);
  });
});

describe('Supabase provider', () => {
  function client(overrides = {}) {
    const store = {
      upload: vi.fn(async (path) => ({ data: { path }, error: null })),
      getPublicUrl: vi.fn((path) => ({ data: { publicUrl: `https://cdn/${path}` } })),
      createSignedUrl: vi.fn(async (path) => ({
        data: { signedUrl: `https://signed/${path}` },
        error: null,
      })),
      remove: vi.fn(async () => ({ error: null })),
      list: vi.fn(async () => ({ data: [{ name: 'a.png', metadata: { size: 5 } }], error: null })),
      ...overrides,
    };
    return { store, client: { storage: { from: vi.fn(() => store) } } };
  }

  it('uploads, lists and removes using the configured bucket name', async () => {
    const { store, client: c } = client();
    const p = createSupabaseStorageProvider({ getClient: () => c });
    expect(
      await p.upload(buckets.avatars, 'a.png', new Blob(['x']), { contentType: 'image/png' }),
    ).toEqual({ path: 'a.png' });
    expect(c.storage.from).toHaveBeenCalledWith('avatars');
    expect(store.upload).toHaveBeenCalledWith('a.png', expect.anything(), {
      contentType: 'image/png',
      upsert: false,
    });
    expect(await p.list(buckets.avatars)).toEqual([{ name: 'a.png', size: 5 }]);
    await p.remove(buckets.avatars, ['a.png']);
    expect(store.remove).toHaveBeenCalledWith(['a.png']);
  });

  it('returns public URLs for public buckets and signed URLs for private ones', async () => {
    const { store, client: c } = client();
    const p = createSupabaseStorageProvider({ getClient: () => c });
    expect(await p.getUrl(buckets.avatars, 'a.png')).toBe('https://cdn/a.png');
    expect(await p.getUrl(buckets.invoices, 'i.pdf', { expiresIn: 60 })).toBe(
      'https://signed/i.pdf',
    );
    expect(store.createSignedUrl).toHaveBeenCalledWith('i.pdf', 60, undefined);
  });

  it('throws provider errors', async () => {
    const boom = new Error('denied');
    const { client: c } = client({ upload: async () => ({ data: null, error: boom }) });
    await expect(
      createSupabaseStorageProvider({ getClient: () => c }).upload(
        buckets.avatars,
        'a',
        new Blob([]),
      ),
    ).rejects.toBe(boom);
  });
});

describe('Worker (R2) provider', () => {
  it('calls the Worker endpoints for the bucket', async () => {
    const http = {
      request: vi.fn(async () => ({ path: 'p.jpg' })),
      get: vi.fn(async (url) =>
        url.endsWith('/url')
          ? { url: 'https://r2/p.jpg' }
          : { items: [{ name: 'p.jpg', size: 3 }] },
      ),
      post: vi.fn(async () => null),
    };
    const p = createWorkerStorageProvider({ http });
    expect(
      await p.upload(buckets.media, 'p.jpg', new Blob(['z']), {
        contentType: 'image/jpeg',
        upsert: true,
      }),
    ).toEqual({ path: 'p.jpg' });
    expect(http.request).toHaveBeenCalledWith(
      'PUT',
      '/api/storage/media/object',
      expect.objectContaining({
        query: { path: 'p.jpg', upsert: 'true' },
        headers: { 'Content-Type': 'image/jpeg' },
      }),
    );
    expect(await p.getUrl(buckets.media, 'p.jpg')).toBe('https://r2/p.jpg');
    expect(await p.list(buckets.media, '2026')).toEqual([{ name: 'p.jpg', size: 3 }]);
    await p.remove(buckets.media, ['p.jpg']);
    expect(http.post).toHaveBeenCalledWith('/api/storage/media/remove', { paths: ['p.jpg'] });
  });
});
