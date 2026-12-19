import { describe, it, expect } from 'vitest';
import { createConfig, defaultConfig, deepMerge, isFeatureEnabled } from '@core/config';

describe('app config', () => {
  it('merges overrides deeply without losing siblings', () => {
    const c = createConfig({ brand: { primary: '#ff0000' }, name: 'Shop' });
    expect(c.name).toBe('Shop');
    expect(c.brand.primary).toBe('#ff0000');
    expect(c.brand.logo.text).toBe(defaultConfig.brand.logo.text);
  });

  it('does not mutate the defaults and returns a frozen object', () => {
    const c = createConfig({ name: 'X' });
    expect(defaultConfig.name).not.toBe('X');
    expect(Object.isFrozen(c)).toBe(true);
  });

  it('replaces arrays instead of merging them', () => {
    expect(deepMerge({ a: [1, 2] }, { a: [3] })).toEqual({ a: [3] });
  });

  it('reports feature flags', () => {
    const c = createConfig({ features: { publicSite: false } });
    expect(isFeatureEnabled('publicSite', c)).toBe(false);
    expect(isFeatureEnabled('appShell', c)).toBe(true);
  });
});
