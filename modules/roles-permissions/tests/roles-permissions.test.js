// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkModuleContract } from '../../../generator/lib/contract.js';
import { checkMigrationSql } from '@core/testing/sqlChecks.js';
import manifest from '../module.json';
import mod from '../index.js';

const sql = (file) => readFileSync(new URL(`../database/${file}`, import.meta.url), 'utf8');

describe('roles-permissions module', () => {
  it('has a valid manifest that matches its code', () => {
    expect(checkModuleContract(manifest, mod)).toEqual([]);
  });

  it.each(manifest.database.migrations)('migration %s passes the safety checks', (file) => {
    expect(checkMigrationSql(sql(file))).toEqual([]);
  });

  it('protects every table with policies and keeps the safety rules in SQL', () => {
    const core = sql('roles_permissions_001_core.sql');
    for (const table of ['roles', 'role_permissions', 'user_roles'])
      expect(core).toMatch(new RegExp(`alter table public.${table} enable row level security`));
    expect(core).toMatch(/can_assign_role/);
    expect(core).toMatch(/cannot remove the last administrator/);
    expect(core).toMatch(/system roles cannot be changed/);
    expect(core).not.toMatch(/create policy \w+ on public\.roles for (insert|update)/);
  });

  it('seeds the system roles', () => {
    const seed = sql('roles_permissions_002_seed_roles.sql');
    expect(seed).toMatch(/'admin'/);
    expect(seed).toMatch(/'\*'/);
    expect(seed).toMatch(/on conflict/i);
  });
});
