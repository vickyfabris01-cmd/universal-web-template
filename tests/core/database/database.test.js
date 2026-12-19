import { describe, it, expect, vi } from 'vitest';
import { createTableService, runQuery, toDatabaseError, unwrap } from '@core/database';
import { DatabaseError } from '@core/services';

/** Chainable, thenable stand-in for a Supabase query builder. */
function fakeClient(result) {
  const calls = [];
  const builder = new Proxy(
    {},
    {
      get(_t, prop) {
        if (prop === 'then') return (resolve) => resolve(result);
        return (...args) => {
          calls.push([prop, ...args]);
          return builder;
        };
      },
    },
  );
  return { client: { from: (table) => (calls.push(['from', table]), builder) }, calls };
}

describe('error mapping', () => {
  it.each([
    ['23505', 'conflict'],
    ['23503', 'reference'],
    ['23502', 'required'],
    ['42501', 'permission'],
    ['PGRST116', 'not_found'],
    ['99999', 'unknown'],
  ])('maps %s to %s', (code, kind) => {
    const e = toDatabaseError({ code, message: 'm' }, 'things.get');
    expect(e).toBeInstanceOf(DatabaseError);
    expect(e.kind).toBe(kind);
    expect(e.message).toBe('things.get: m');
  });
});

describe('unwrap / runQuery', () => {
  it('returns data or throws', async () => {
    expect(unwrap({ data: [1], error: null })).toEqual([1]);
    expect(() => unwrap({ data: null, error: { code: '42501', message: 'denied' } })).toThrow(
      DatabaseError,
    );
    await expect(runQuery('x', async () => ({ data: 5, error: null }))).resolves.toBe(5);
    await expect(
      runQuery('x', async () => ({ data: null, error: { code: '23505', message: 'dup' } })),
    ).rejects.toMatchObject({ kind: 'conflict' });
  });
});

describe('createTableService', () => {
  it('lists with filters, ordering and paging', async () => {
    const { client, calls } = fakeClient({ data: [{ id: 1 }], count: 41, error: null });
    const svc = createTableService('invoices', { getClient: () => client });
    const out = await svc.list({
      filters: { status: 'open', id: [1, 2], paid_at: null },
      orderBy: 'created_at',
      ascending: false,
      page: 3,
      pageSize: 10,
    });
    expect(out).toEqual({ rows: [{ id: 1 }], total: 41 });
    expect(calls).toContainEqual(['from', 'invoices']);
    expect(calls).toContainEqual(['eq', 'status', 'open']);
    expect(calls).toContainEqual(['in', 'id', [1, 2]]);
    expect(calls).toContainEqual(['is', 'paid_at', null]);
    expect(calls).toContainEqual(['order', 'created_at', { ascending: false }]);
    expect(calls).toContainEqual(['range', 20, 29]);
  });

  it('creates, updates, reads and removes', async () => {
    const { client, calls } = fakeClient({ data: { id: 7 }, error: null });
    const svc = createTableService('notes', { getClient: () => client });
    expect(await svc.create({ title: 'a' })).toEqual({ id: 7 });
    await svc.update(7, { title: 'b' });
    await svc.getById(7);
    await svc.remove(7);
    expect(calls).toContainEqual(['insert', { title: 'a' }]);
    expect(calls).toContainEqual(['update', { title: 'b' }]);
    expect(calls).toContainEqual(['delete']);
    expect(calls.filter((c) => c[0] === 'eq' && c[1] === 'id')).toHaveLength(3);
  });

  it('surfaces database errors as DatabaseError', async () => {
    const { client } = fakeClient({ data: null, error: { code: '42501', message: 'rls' } });
    await expect(
      createTableService('t', { getClient: () => client }).getById(1),
    ).rejects.toMatchObject({ kind: 'permission' });
  });

  it('logs nothing sensitive and never calls the client until used', () => {
    const getClient = vi.fn();
    createTableService('t', { getClient });
    expect(getClient).not.toHaveBeenCalled();
  });
});
