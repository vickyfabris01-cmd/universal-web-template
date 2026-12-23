// @vitest-environment node
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { assembleProject } from '../../generator/lib/assemble.js';
import { expandSelection, loadPresets } from '../../generator/lib/presets.js';
import { discoverModules } from '../../generator/lib/registry.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const presets = loadPresets(path.join(root, 'generator', 'presets.json'));
const { modules } = discoverModules(path.join(root, 'modules'));
const tmp = mkdtempSync(path.join(os.tmpdir(), 'uwf-presets-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('presets', () => {
  it('only name modules that exist', () => {
    for (const [name, preset] of Object.entries(presets)) {
      for (const m of preset.modules.filter((x) => x !== '*')) {
        expect(modules.has(m), `${name}: ${m}`).toBe(true);
      }
    }
  });

  it('expands names, "*" and explicit modules without repeats', () => {
    const all = [...modules.keys()];
    expect(expandSelection({ preset: 'full' }, presets, all)).toHaveLength(all.length);
    expect(
      expandSelection({ preset: 'minimal', modules: ['orders', 'user-settings'] }, presets, all),
    ).toEqual(['user-management', 'user-settings', 'orders']);
    expect(() => expandSelection({ preset: 'nope' }, presets, all)).toThrow(/Unknown preset/);
  });

  it('generates a complete project from the full preset', () => {
    const dest = path.join(tmp, 'full');
    const result = assembleProject({
      masterRoot: root,
      dest,
      name: 'Everything Co',
      modules: expandSelection({ preset: 'full' }, presets, [...modules.keys()]),
      git: false,
    });
    expect(result.record.modules).toHaveLength(modules.size);
    for (const name of modules.keys())
      expect(existsSync(path.join(dest, 'modules', name))).toBe(true);
    const migrations = readdirSync(path.join(dest, 'supabase', 'migrations'));
    expect(migrations.length).toBe(result.record.migrations.length);
    expect(migrations.some((f) => f.includes('report_summary') || f.includes('reports_001'))).toBe(
      true,
    );
  }, 60000);
});
