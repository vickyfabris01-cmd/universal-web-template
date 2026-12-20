// @vitest-environment node
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { assembleProject, shortNameOf, slugify } from '../../generator/lib/assemble.js';
import { parseArgs } from '../../generator/cli.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tmp = mkdtempSync(path.join(os.tmpdir(), 'uwf-asm-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const read = (...p) => readFileSync(path.join(...p), 'utf8');
const json = (...p) => JSON.parse(read(...p));

describe('helpers', () => {
  it('slugifies and abbreviates names', () => {
    expect(slugify('Riverside School!')).toBe('riverside-school');
    expect(slugify('***')).toBe('app');
    expect(shortNameOf('Riverside School')).toBe('RS');
    expect(shortNameOf('Mwangi')).toBe('MWA');
    expect(shortNameOf('Big Blue Sky Co')).toBe('BBS');
  });

  it('parses command-line flags', () => {
    expect(parseArgs(['--name', 'My App', '--yes', '--modules', 'a,b', '--no-git'])).toEqual({
      name: 'My App',
      yes: true,
      modules: 'a,b',
      'no-git': true,
    });
  });
});

describe('assembleProject', () => {
  const dest = path.join(tmp, 'riverside');
  const now = new Date('2026-02-03T04:05:06Z');
  const result = assembleProject({
    masterRoot: root,
    dest,
    name: 'Riverside School',
    modules: ['user-management'],
    description: 'School portal',
    primaryColor: '#2255CC',
    git: false,
    now,
  });

  it('includes the chosen modules and their dependencies only', () => {
    expect(readdirSync(path.join(dest, 'modules')).sort()).toEqual([
      'authentication',
      'roles-permissions',
      'user-management',
    ]);
    expect(result.record.modules.map((m) => [m.name, m.addedAsDependencyOf])).toEqual([
      ['authentication', 'user-management'],
      ['roles-permissions', 'user-management'],
      ['user-management', null],
    ]);
    expect(existsSync(path.join(dest, 'modules/user-settings'))).toBe(false);
  });

  it('is independent of the master: no generator, no scaffolding, no master-only tests', () => {
    expect(existsSync(path.join(dest, 'generator/cli.js'))).toBe(false);
    expect(existsSync(path.join(dest, 'scripts/new-module.mjs'))).toBe(false);
    expect(existsSync(path.join(dest, 'tests/core/repo-structure.test.js'))).toBe(false);
    expect(existsSync(path.join(dest, 'tests/integration'))).toBe(false);
    expect(existsSync(path.join(dest, 'node_modules'))).toBe(false);
    expect(existsSync(path.join(dest, 'generator/lib/contract.js'))).toBe(true); // module tests need it
    expect(existsSync(path.join(dest, 'tests/core/app/app.test.jsx'))).toBe(true);
    expect(existsSync(path.join(dest, 'modules/roles-permissions/tests/permissions.test.js'))).toBe(
      true,
    );
  });

  it('applies the project identity and brand', () => {
    const config = read(dest, 'core/config/app.config.js');
    expect(config).toContain('createConfig({');
    expect(config).toContain('"name": "Riverside School"');
    expect(config).toContain('"primary": "#2255CC"');
    expect(config).toContain('"storageKey": "riverside-school-theme"');
    expect(config).not.toContain('createConfig({});');
    const html = read(dest, 'index.html');
    expect(html).toContain('<title>Riverside School</title>');
    expect(html).toContain("localStorage.getItem('riverside-school-theme')");
    expect(read(dest, 'public/favicon.svg')).toContain('#2255CC');
    expect(read(root, 'core/config/app.config.js')).toContain('createConfig({});'); // master untouched
  });

  it('writes package.json, env example and docs for the project', () => {
    const pkg = json(dest, 'package.json');
    expect(pkg.name).toBe('riverside-school');
    expect(pkg.scripts['new:module']).toBeUndefined();
    expect(pkg.scripts.generate).toBeUndefined();
    expect(pkg.scripts.build).toBe('vite build');
    expect(read(dest, '.env.example')).toContain('VITE_SUPABASE_URL');
    const readme = read(dest, 'README.md');
    expect(readme).toMatch(/Riverside School/);
    expect(readme).toMatch(/user-management 0\.1\.0/);
    expect(readme).toMatch(/\*\*authentication:\*\* In Supabase/);
  });

  it('puts migrations in dependency order with increasing timestamps', () => {
    const files = readdirSync(path.join(dest, 'supabase/migrations'));
    expect(files).toEqual([
      '20260203040506_core_001_foundation.sql',
      '20260203040507_roles_permissions_001_core.sql',
      '20260203040508_roles_permissions_002_seed_roles.sql',
      '20260203040509_user_management_001_profiles.sql',
      '20260203040510_user_management_002_avatar_storage.sql',
    ]);
    expect(result.record.migrations).toEqual(files);
  });

  it('records what it was built from', () => {
    const record = json(dest, 'uwf.manifest.json');
    expect(record).toMatchObject({
      generator: '0.1.0',
      core: json(root, 'core/core.json').version,
      project: { name: 'Riverside School' },
      createdAt: now.toISOString(),
    });
  });

  it('builds a core-only project', () => {
    const bare = path.join(tmp, 'bare');
    const r = assembleProject({ masterRoot: root, dest: bare, name: 'Bare', git: false, now });
    expect(readdirSync(path.join(bare, 'modules'))).toEqual([]);
    expect(r.record.migrations).toEqual(['20260203040506_core_001_foundation.sql']);
  });

  it('merges module npm packages into the project', () => {
    const fakeRoot = path.join(tmp, 'master-copy');
    // minimal master with one module that adds a package
    cpSync(root, fakeRoot, {
      recursive: true,
      filter: (s) => !/node_modules|\.git(\/|$)|dist/.test(s),
    });
    const manifestPath = path.join(fakeRoot, 'modules/user-settings/module.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifest.packages = { 'date-fns': '^3.0.0' };
    writeFileSync(manifestPath, JSON.stringify(manifest));
    const out = path.join(tmp, 'with-packages');
    assembleProject({
      masterRoot: fakeRoot,
      dest: out,
      name: 'Pk',
      modules: ['user-settings'],
      git: false,
    });
    expect(json(out, 'package.json').dependencies['date-fns']).toBe('^3.0.0');
  });

  it('refuses a non-empty destination, unknown modules and incompatible combinations', () => {
    expect(() => assembleProject({ masterRoot: root, dest, name: 'Again', git: false })).toThrow(
      /not empty/,
    );
    expect(() =>
      assembleProject({
        masterRoot: root,
        dest: path.join(tmp, 'x1'),
        name: 'X',
        modules: ['billing'],
        git: false,
      }),
    ).toThrow(/Unknown module "billing"/);
    expect(existsSync(path.join(tmp, 'x1'))).toBe(false);
  });

  it('initialises an independent Git repository when asked', () => {
    const withGit = path.join(tmp, 'withgit');
    const r = assembleProject({
      masterRoot: root,
      dest: withGit,
      name: 'Git Test',
      modules: ['authentication'],
      git: true,
    });
    expect(r.gitInitialised).toBe(true);
    expect(existsSync(path.join(withGit, '.git'))).toBe(true);
  });
});
