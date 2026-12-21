// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { discoverModules } from '../../generator/lib/registry.js';
import { resolveModules } from '../../generator/lib/resolve.js';
import { collectMigrations } from '../../generator/lib/migrations.js';
import { checkMigrationSql } from '@core/testing/sqlChecks.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { modules, problems } = discoverModules(path.join(root, 'modules'));
const core = JSON.parse(readFileSync(path.join(root, 'core/core.json'), 'utf8'));
const coreMigrationsDir = path.join(root, 'core/database/migrations');
const coreFiles = ['core_001_foundation.sql'];

describe('the module set in this repository', () => {
  it('has no discovery problems and contains the identity modules', () => {
    expect(problems).toEqual([]);
    expect([...modules.keys()].sort()).toEqual([
      'authentication',
      'content-management',
      'roles-permissions',
      'user-management',
      'user-settings',
    ]);
  });

  it('resolves together with the current core', () => {
    const r = resolveModules([...modules.keys()], modules, { coreVersion: core.version });
    expect(r.errors).toEqual([]);
    expect(r.order.indexOf('authentication')).toBeLessThan(r.order.indexOf('roles-permissions'));
    expect(r.order.indexOf('roles-permissions')).toBeLessThan(r.order.indexOf('user-management'));
  });

  it('pulls in dependencies when only user-management is chosen', () => {
    const r = resolveModules(['user-management'], modules, { coreVersion: core.version });
    expect(r.order).toEqual(['authentication', 'roles-permissions', 'user-management']);
    expect(r.added.map((a) => a.name).sort()).toEqual(['authentication', 'roles-permissions']);
  });

  it('declares each permission exactly once across all modules', () => {
    const keys = [...modules.values()].flatMap((m) => m.manifest.permissions.map((p) => p.key));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.sort()).toEqual([
      'content.manage',
      'roles.assign',
      'roles.manage',
      'roles.read',
      'users.manage',
      'users.read',
    ]);
  });

  it('claims each route path once', () => {
    const paths = [...modules.values()].flatMap((m) => m.manifest.routes.map((r) => r.path));
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe('database migrations across modules', () => {
  const order = resolveModules([...modules.keys()], modules, {
    coreVersion: core.version,
  }).order.map((n) => modules.get(n));
  const migrations = collectMigrations({ coreMigrationsDir, coreFiles, modules: order });

  it('run core first, then modules in dependency order', () => {
    expect(migrations.map((m) => m.file)).toEqual([
      'core_001_foundation.sql',
      'roles_permissions_001_core.sql',
      'roles_permissions_002_seed_roles.sql',
      'content_management_001_pages.sql',
      'user_management_001_profiles.sql',
      'user_management_002_avatar_storage.sql',
      'user_settings_001_preferences.sql',
    ]);
  });

  it('only call database functions that an earlier migration (or the same file) has created', () => {
    const defined = new Set();
    for (const m of migrations) {
      const sql = m.sql.replace(/--.*$/gm, '');
      const localDefinitions = [
        ...sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+public\.(\w+)/gi),
      ].map((x) => x[1]);
      const used = [...sql.matchAll(/public\.(\w+)\(/g)]
        .map((x) => x[1])
        .filter(
          (name) =>
            !['profiles', 'roles', 'user_roles', 'role_permissions', 'user_preferences'].includes(
              name,
            ),
        );
      for (const name of used) {
        expect(
          defined.has(name) || localDefinitions.includes(name),
          `${m.file} uses public.${name}() before it exists`,
        ).toBe(true);
      }
      localDefinitions.forEach((n) => defined.add(n));
    }
  });

  it('only reference tables that already exist', () => {
    const created = new Set(['users']); // auth.users from Supabase
    for (const m of migrations) {
      const sql = m.sql.replace(/--.*$/gm, '');
      for (const t of sql.matchAll(/create\s+table\s+public\.(\w+)/gi)) created.add(t[1]);
      for (const ref of sql.matchAll(/\breferences\s+(?:public\.|auth\.)?(\w+)/gi)) {
        expect(created.has(ref[1]), `${m.file} references table ${ref[1]} before it exists`).toBe(
          true,
        );
      }
    }
  });

  it('every migration passes the safety checks', () => {
    for (const m of migrations) expect(checkMigrationSql(m.sql), m.file).toEqual([]);
  });
});
