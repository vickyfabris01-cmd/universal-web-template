// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkModuleContract } from '../../../generator/lib/contract.js';
import { checkMigrationSql } from '@core/testing/sqlChecks.js';
import manifest from '../module.json';
import mod from '../index.js';

const sql = (file) => readFileSync(new URL(`../database/${file}`, import.meta.url), 'utf8');

describe('user-management module', () => {
  it('has a valid manifest that matches its code', () => {
    expect(checkModuleContract(manifest, mod)).toEqual([]);
  });

  it.each(manifest.database.migrations)('migration %s passes the safety checks', (file) => {
    expect(checkMigrationSql(sql(file))).toEqual([]);
  });

  it('limits what people can edit about themselves and guards status changes', () => {
    const s = sql('user_management_001_profiles.sql');
    expect(s).toMatch(/revoke update on public\.profiles from authenticated/);
    expect(s).toMatch(/grant update \(full_name, phone, avatar_url\)/);
    expect(s).not.toMatch(/grant update \([^)]*status/);
    expect(s).toMatch(/has_permission\('users\.manage'\)/);
    expect(s).toMatch(/you cannot change your own account status/);
    expect(s).toMatch(/banned_until/);
    expect(s).toMatch(/create policy profiles_select[\s\S]*has_permission\('users\.read'\)/);
  });

  it("keeps avatar uploads inside each user's own folder", () => {
    const s = sql('user_management_002_avatar_storage.sql');
    expect(s.match(/storage\.foldername\(name\)\)\[1\] = auth\.uid\(\)::text/g) ?? []).toHaveLength(
      4,
    );
  });
});
