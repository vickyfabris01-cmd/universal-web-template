import { describe, it, expect } from 'vitest';
import { validateEnv, loadEnv, getEnv, resetEnvCache } from '@core/config';

describe('validateEnv', () => {
  it('applies defaults and accepts an empty environment', () => {
    const r = validateEnv({});
    expect(r.ok).toBe(true);
    expect(r.values.VITE_APP_ENV).toBe('development');
    expect(r.values.VITE_API_BASE_URL).toBe('');
  });

  it('rejects invalid URLs and non-http protocols', () => {
    expect(validateEnv({ VITE_APP_URL: 'not a url' }).ok).toBe(false);
    expect(validateEnv({ VITE_APP_URL: 'ftp://example.com' }).ok).toBe(false);
    expect(validateEnv({ VITE_APP_URL: 'https://example.com' }).ok).toBe(true);
  });

  it('rejects unknown enum values', () => {
    const r = validateEnv({ VITE_LOG_LEVEL: 'loud' });
    expect(r.ok).toBe(false);
    expect(r.errors[0].key).toBe('VITE_LOG_LEVEL');
  });

  it('requires Supabase variables together', () => {
    const only = validateEnv({ VITE_SUPABASE_URL: 'https://x.supabase.co' });
    expect(only.ok).toBe(false);
    expect(only.errors[0].message).toMatch(/VITE_SUPABASE_ANON_KEY/);
    const both = validateEnv({
      VITE_SUPABASE_URL: 'https://x.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon',
    });
    expect(both.ok).toBe(true);
  });

  it('treats blank strings as unset', () => {
    expect(validateEnv({ VITE_SUPABASE_URL: '  ', VITE_SUPABASE_ANON_KEY: '' }).ok).toBe(true);
  });

  it('honours required specs', () => {
    const r = validateEnv({}, { NEEDED: { type: 'string', required: true } });
    expect(r.ok).toBe(false);
  });
});

describe('loadEnv / getEnv', () => {
  it('derives the app environment from the Vite mode', () => {
    expect(loadEnv({ MODE: 'staging' }).values.VITE_APP_ENV).toBe('staging');
  });

  it('getEnv returns validated values in the test environment', () => {
    resetEnvCache();
    expect(getEnv().VITE_APP_ENV).toBe('test');
  });
});
