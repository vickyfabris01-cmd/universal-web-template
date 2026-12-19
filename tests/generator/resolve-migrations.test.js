// @ts-check
// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { discoverModules } from '../../generator/lib/registry.js';
import { resolveModules, resolveOrThrow, ResolutionError } from '../../generator/lib/resolve.js';
import { collectMigrations, toSupabaseFiles } from '../../generator/lib/migrations.js';
import { scaffoldModule } from '../../generator/lib/scaffold.js';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'uwf-gen-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

/** Builds a modules directory: spec is { name: { version, deps, migrations, core } } */
function fixture(spec) {
  const dir = mkdtempSync(path.join(tmp, 'mods-'));
  for (const [name, s] of Object.entries(spec)) {
    const root = path.join(dir, name);
    mkdirSync(path.join(root, 'database'), { recursive: true });
    const prefix = name.replace(/-/g, '_');
    const migrations = (s.migrations ?? []).map(
      (n) => `${prefix}_${String(n).padStart(3, '0')}_x.sql`,
    );
    for (const m of migrations) writeFileSync(path.join(root, 'database', m), `-- ${m}`);
    writeFileSync(path.join(root, 'index.js'), 'export default {}');
    writeFileSync(
      path.join(root, 'module.json'),
      JSON.stringify({
        name,
        version: s.version ?? '0.1.0',
        description: name,
        core: s.core ?? '>=0.1.0 <1.0.0',
        dependencies: s.deps ?? {},
        packages: {},
        adapters: [],
        database: { migrations },
        env: [],
        routes: [],
        permissions: [],
        provides: [],
        setup: [],
      }),
    );
  }
  return dir;
}
const load = (spec) => {
  const { modules, problems } = discoverModules(fixture(spec));
  expect(problems).toEqual([]);
  return modules;
};
const R = '>=0.1.0 <1.0.0';

describe('discoverModules', () => {
  it('reports invalid manifests, missing migrations and name mismatches', () => {
    const dir = fixture({ good: {} });
    mkdirSync(path.join(dir, 'nomanifest'));
    mkdirSync(path.join(dir, 'broken'));
    writeFileSync(path.join(dir, 'broken', 'module.json'), '{nope');
    mkdirSync(path.join(dir, 'ignored'));
    mkdirSync(path.join(dir, '_hidden'));
    const { modules, problems } = discoverModules(dir);
    expect([...modules.keys()]).toEqual(['good']);
    expect(problems.join('\n')).toMatch(/nomanifest: missing module.json/);
    expect(problems.join('\n')).toMatch(/broken: module.json is not valid JSON/);
    rmSync(path.join(dir, 'good', 'database'), { recursive: true, force: true });
    const mig = fixture({ withmig: { migrations: [1] } });
    rmSync(path.join(mig, 'withmig', 'database', 'withmig_001_x.sql'));
    expect(discoverModules(mig).problems.join('\n')).toMatch(/listed but missing/);
  });
});

describe('resolveModules', () => {
  const mods = () =>
    load({
      authentication: {},
      'roles-permissions': { deps: { authentication: R } },
      'user-management': { deps: { authentication: R, 'roles-permissions': R } },
      notes: {},
    });

  it('adds transitive dependencies and orders dependencies first', () => {
    const r = resolveModules(['user-management'], mods(), { coreVersion: '0.1.0' });
    expect(r.errors).toEqual([]);
    expect(r.order).toEqual(['authentication', 'roles-permissions', 'user-management']);
    expect(r.added.map((a) => a.name).sort()).toEqual(['authentication', 'roles-permissions']);
    expect(r.added.find((a) => a.name === 'roles-permissions')?.requiredBy).toBe('user-management');
  });

  it('does not report selected modules as added, and keeps output stable', () => {
    const r = resolveModules(['user-management', 'authentication', 'notes'], mods(), {
      coreVersion: '0.1.0',
    });
    expect(r.added.map((a) => a.name)).toEqual(['roles-permissions']);
    expect(r.order).toEqual(['authentication', 'notes', 'roles-permissions', 'user-management']);
  });

  it('rejects unknown modules, listing what exists', () => {
    const r = resolveModules(['billing'], mods(), { coreVersion: '0.1.0' });
    expect(r.errors[0]).toMatch(/Unknown module "billing".*authentication/);
  });

  it('rejects incompatible core and dependency versions', () => {
    const m = load({
      a: { version: '2.0.0' },
      b: { deps: { a: '>=0.1.0 <1.0.0' } },
      c: { core: '>=1.0.0 <2.0.0' },
    });
    expect(resolveModules(['b'], m, { coreVersion: '0.1.0' }).errors.join('\n')).toMatch(
      /needs a >=0.1.0 <1.0.0, but a is 2.0.0/,
    );
    expect(resolveModules(['c'], m, { coreVersion: '0.1.0' }).errors.join('\n')).toMatch(
      /supports core >=1.0.0 <2.0.0, but this is core 0.1.0/,
    );
  });

  it('detects missing dependencies and cycles', () => {
    const m = load({ a: { deps: { ghost: R } }, x: { deps: { y: R } }, y: { deps: { x: R } } });
    expect(resolveModules(['a'], m, { coreVersion: '0.1.0' }).errors.join('\n')).toMatch(
      /"ghost", which does not exist/,
    );
    expect(resolveModules(['x'], m, { coreVersion: '0.1.0' }).errors.join('\n')).toMatch(
      /Circular dependency/,
    );
  });

  it('resolveOrThrow throws a ResolutionError', () => {
    expect(() => resolveOrThrow(['nope'], mods(), { coreVersion: '0.1.0' })).toThrow(
      ResolutionError,
    );
    expect(resolveOrThrow([], mods(), { coreVersion: '0.1.0' }).order).toEqual([]);
  });
});

describe('migration ordering', () => {
  it('puts core first, then modules in dependency order, numbered within each', () => {
    const m = load({
      authentication: { migrations: [1] },
      profiles: { deps: { authentication: R }, migrations: [1, 2] },
    });
    const coreDir = mkdtempSync(path.join(tmp, 'core-'));
    writeFileSync(path.join(coreDir, 'core_001_foundation.sql'), '-- core 1');
    writeFileSync(path.join(coreDir, 'core_002_more.sql'), '-- core 2');
    const order = resolveOrThrow(['profiles'], m, { coreVersion: '0.1.0' }).order.map((n) =>
      m.get(n),
    );
    const list = collectMigrations({
      coreMigrationsDir: coreDir,
      coreFiles: ['core_002_more.sql', 'core_001_foundation.sql'],
      modules: order,
    });
    expect(list.map((x) => `${x.owner}:${x.number}`)).toEqual([
      'core:1',
      'core:2',
      'authentication:1',
      'profiles:1',
      'profiles:2',
    ]);

    const files = toSupabaseFiles(list, new Date('2026-01-01T00:00:00Z'));
    expect(files.map((f) => f.fileName)).toEqual([
      '20260101000000_core_001_foundation.sql',
      '20260101000001_core_002_more.sql',
      '20260101000002_authentication_001_x.sql',
      '20260101000003_profiles_001_x.sql',
      '20260101000004_profiles_002_x.sql',
    ]);
    expect([...files.map((f) => f.fileName)].sort()).toEqual(files.map((f) => f.fileName));
  });

  it('rejects misnamed core migrations', () => {
    expect(() =>
      collectMigrations({ coreMigrationsDir: tmp, coreFiles: ['init.sql'], modules: [] }),
    ).toThrow(/core_NNN/);
  });
});

describe('scaffoldModule', () => {
  it('creates a valid module from the template', () => {
    const dir = mkdtempSync(path.join(tmp, 'scaf-'));
    const created = scaffoldModule({
      modulesDir: dir,
      name: 'booking-engine',
      dependencies: { authentication: R },
      description: 'Bookings',
    });
    for (const f of [
      'module.json',
      'index.js',
      'README.md',
      'tests/booking-engine.test.js',
      'docs/overview.md',
    ])
      expect(existsSync(path.join(created, f))).toBe(true);
    const manifest = JSON.parse(readFileSync(path.join(created, 'module.json'), 'utf8'));
    expect(manifest).toMatchObject({
      name: 'booking-engine',
      description: 'Bookings',
      dependencies: { authentication: R },
    });
    expect(readFileSync(path.join(created, 'README.md'), 'utf8')).toMatch(
      /booking_engine_NNN_description.sql/,
    );
    expect(readFileSync(path.join(created, 'index.js'), 'utf8')).toMatch(/Booking engine module/);
  });

  it('refuses bad names and duplicates', () => {
    const dir = mkdtempSync(path.join(tmp, 'scaf-'));
    expect(() => scaffoldModule({ modulesDir: dir, name: 'Bad_Name' })).toThrow(/kebab-case/);
    scaffoldModule({ modulesDir: dir, name: 'once' });
    expect(() => scaffoldModule({ modulesDir: dir, name: 'once' })).toThrow(/already exists/);
  });
});
