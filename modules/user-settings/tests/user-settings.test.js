// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkModuleContract } from '../../../generator/lib/contract.js';
import { checkMigrationSql } from '@core/testing/sqlChecks.js';
import manifest from '../module.json';
import mod from '../index.js';

describe('user-settings module', () => {
  it('has a valid manifest that matches its code', () => {
    expect(checkModuleContract(manifest, mod)).toEqual([]);
  });

  it('migration passes the safety checks and restricts every policy to the owner', () => {
    const sql = readFileSync(
      new URL('../database/user_settings_001_preferences.sql', import.meta.url),
      'utf8',
    );
    expect(checkMigrationSql(sql)).toEqual([]);
    const policies = sql.match(/create policy[^;]+;/g) ?? [];
    expect(policies).toHaveLength(4);
    for (const p of policies) expect(p).toMatch(/user_id = auth\.uid\(\)/);
  });
});
