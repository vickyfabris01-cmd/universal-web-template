import { describe, expect, it } from 'vitest';
import { checkModuleContract } from '../../../generator/lib/contract.js';
import manifest from '../module.json';
import mod from '../index.js';

describe('authentication module', () => {
  it('has a valid manifest that matches its code', () => {
    expect(checkModuleContract(manifest, mod)).toEqual([]);
  });
});
