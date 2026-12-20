// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { checkMigrationSql } from '@core/testing/sqlChecks.js';
import { createFakeSupabase, opsFor } from '@core/testing/fakeSupabase.js';
import { readFileSync } from 'node:fs';

describe('checkMigrationSql', () => {
  it('accepts a table with RLS and a safe definer function', () => {
    const sql = `create table public.notes (id int);
      alter table public.notes enable row level security;
      create or replace function public.f() returns int language sql security definer set search_path = public as $$ select 1 $$;`;
    expect(checkMigrationSql(sql)).toEqual([]);
  });

  it('flags tables without RLS, unsafe definers and risky grants', () => {
    const problems = checkMigrationSql(`create table notes (id int);
      create function f() returns int language sql security definer as $$ select 1 $$;
      alter table notes disable row level security;
      grant all on notes to anon;`);
    expect(problems.join('\n')).toMatch(/table "notes" does not enable/);
    expect(problems.join('\n')).toMatch(/function f is SECURITY DEFINER/);
    expect(problems.join('\n')).toMatch(/disables row-level security/);
    expect(problems.join('\n')).toMatch(/grants write access on tables to anon/);
  });

  it('ignores commented-out SQL', () => {
    expect(checkMigrationSql('-- create table x (id int);')).toEqual([]);
  });

  it('passes the core migration', () => {
    expect(
      checkMigrationSql(
        readFileSync(
          new URL('../../../core/database/migrations/core_001_foundation.sql', import.meta.url),
          'utf8',
        ),
      ),
    ).toEqual([]);
  });
});

describe('createFakeSupabase', () => {
  it('records chained calls and resolves configured results', async () => {
    const { client, log } = createFakeSupabase({
      tables: { notes: (ops) => ({ data: ops.map((o) => o[0]), error: null }) },
      rpc: { ping: { data: 'pong', error: null } },
    });
    const res = await client.from('notes').select('*').eq('id', 1);
    expect(res.data).toEqual(['select', 'eq']);
    expect(opsFor(log, 'notes')).toEqual([
      ['select', '*'],
      ['eq', 'id', 1],
    ]);
    expect(await client.rpc('ping', { a: 1 })).toEqual({ data: 'pong', error: null });
    expect(log.at(-1)).toEqual({ rpc: 'ping', args: { a: 1 } });
    expect(await client.from('unknown')).toEqual({ data: null, error: null });
  });
});
