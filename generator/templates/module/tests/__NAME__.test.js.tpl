import { describe, expect, it } from 'vitest';
import { validateManifest } from '../../../generator/lib/manifest.js';
import manifest from '../module.json';
import mod from '../index.js';

describe('__NAME__ module', () => {
  it('has a valid manifest', () => {
    expect(validateManifest(manifest)).toEqual({ valid: true, errors: [] });
  });

  it('declares the same routes and permissions as its manifest', () => {
    expect(mod.permissions.map((p) => p.key).sort()).toEqual(manifest.permissions.map((p) => p.key).sort());
  });
});
