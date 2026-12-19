// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  compareVersions,
  isValidRange,
  parseVersion,
  satisfies,
} from '../../generator/lib/semver.js';
import {
  migrationPrefix,
  parseMigrationFile,
  validateManifest,
} from '../../generator/lib/manifest.js';

describe('semver', () => {
  it('parses and compares versions numerically', () => {
    expect(parseVersion('1.2.3')).toEqual([1, 2, 3]);
    expect(parseVersion('1.2')).toBeNull();
    expect(compareVersions('1.10.0', '1.9.9')).toBeGreaterThan(0);
    expect(compareVersions('0.1.0', '0.1.0')).toBe(0);
    expect(() => compareVersions('x', '1.0.0')).toThrow();
  });

  it.each([
    ['0.1.0', '>=0.1.0 <1.0.0', true],
    ['1.0.0', '>=0.1.0 <1.0.0', false],
    ['1.4.2', '^1.2.0', true],
    ['2.0.0', '^1.2.0', false],
    ['0.2.5', '^0.2.1', true],
    ['0.3.0', '^0.2.1', false],
    ['1.2.9', '~1.2.3', true],
    ['1.3.0', '~1.2.3', false],
    ['1.2.3', '1.2.3', true],
    ['1.2.4', '=1.2.3', false],
    ['5.0.0', '*', true],
    ['0.0.9', '>0.1.0', false],
  ])('%s satisfies %s -> %s', (version, range, expected) => {
    expect(satisfies(version, range)).toBe(expected);
  });

  it('validates ranges', () => {
    expect(isValidRange('>=1.0.0 <2.0.0')).toBe(true);
    expect(isValidRange('latest')).toBe(false);
    expect(isValidRange('')).toBe(false);
  });
});

const valid = () => ({
  name: 'user-management',
  version: '0.1.0',
  description: 'Users',
  core: '>=0.1.0 <1.0.0',
  dependencies: { authentication: '>=0.1.0 <1.0.0' },
  packages: {},
  adapters: ['storage'],
  database: { migrations: ['user_management_001_profiles.sql', 'user_management_002_more.sql'] },
  env: [{ key: 'VITE_X', required: false, description: 'x' }],
  routes: [{ path: '/app/users', access: 'protected', permission: 'users.read' }],
  permissions: [{ key: 'users.read', description: 'View users' }],
  provides: ['profiles'],
  setup: ['Run the migrations'],
});

describe('manifest validation', () => {
  it('accepts a complete manifest', () => {
    expect(validateManifest(valid())).toEqual({ valid: true, errors: [] });
  });

  it('names migration files from the module name', () => {
    expect(migrationPrefix('user-management')).toBe('user_management');
    expect(parseMigrationFile('user-management', 'user_management_003_x.sql')).toEqual({
      number: 3,
      label: 'x',
    });
    expect(parseMigrationFile('user-management', 'roles_001_x.sql')).toBeNull();
  });

  it.each([
    ['bad name', (m) => (m.name = 'User_Management'), /kebab-case/],
    ['bad version', (m) => (m.version = '1.0'), /version/],
    ['missing description', (m) => (m.description = ' '), /description/],
    ['bad core range', (m) => (m.core = 'newest'), /core must/],
    ['self dependency', (m) => (m.dependencies = { 'user-management': '*' }), /itself/],
    [
      'bad dependency range',
      (m) => (m.dependencies = { authentication: 'x' }),
      /valid version range/,
    ],
    ['unknown adapter', (m) => (m.adapters = ['sms']), /adapters/],
    ['wrong migration name', (m) => (m.database.migrations = ['001_x.sql']), /must be named/],
    [
      'migration gap',
      (m) => (m.database.migrations = ['user_management_002_x.sql']),
      /out of sequence/,
    ],
    ['env shape', (m) => (m.env = [{ key: 'A' }]), /env entry/],
    ['route access', (m) => (m.routes = [{ path: '/x', access: 'secret' }]), /access/],
    [
      'permission key',
      (m) => (m.permissions = [{ key: 'Users', description: 'x' }]),
      /permission needs/,
    ],
    [
      'duplicate permission',
      (m) => (m.permissions = [valid().permissions[0], valid().permissions[0]]),
      /duplicate permission/,
    ],
    ['setup type', (m) => (m.setup = [1]), /setup/],
  ])('rejects: %s', (_label, mutate, pattern) => {
    const m = valid();
    mutate(m);
    const result = validateManifest(m);
    expect(result.valid).toBe(false);
    expect(result.errors.join('\n')).toMatch(pattern);
  });

  it('reports every problem, and rejects non-objects', () => {
    expect(validateManifest({}).errors.length).toBeGreaterThan(5);
    expect(validateManifest(null).valid).toBe(false);
    expect(validateManifest([]).valid).toBe(false);
  });
});
