// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const root = new URL('../../', import.meta.url);
const has = (p) => existsSync(new URL(p, root));

describe('repository structure (Phase 1)', () => {
  it.each([
    'core/app',
    'core/config',
    'core/routing',
    'core/database',
    'core/services',
    'core/security',
    'core/logging',
    'core/ui',
    'modules',
    'adapters/payments',
    'adapters/email',
    'adapters/storage',
    'examples',
    'generator',
    'docs',
    'scripts',
    'tests/core',
    'tests/modules',
    'tests/integration',
    'tests/e2e',
  ])('has the %s directory', (dir) => {
    expect(has(dir)).toBe(true);
  });

  it.each(['README.md', 'package.json', '.env.example', '.gitignore', 'CHANGELOG.md'])(
    'has %s',
    (file) => {
      expect(has(file)).toBe(true);
    },
  );

  it('keeps secrets out of Git', () => {
    const ignore = readFileSync(new URL('.gitignore', root), 'utf8');
    expect(ignore).toMatch(/^\.env$/m);
  });

  it('has a valid core manifest', () => {
    const core = JSON.parse(readFileSync(new URL('core/core.json', root), 'utf8'));
    expect(core.name).toBe('core');
    expect(core.version).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
