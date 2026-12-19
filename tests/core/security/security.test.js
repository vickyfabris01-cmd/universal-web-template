import { describe, it, expect } from 'vitest';
import { ConfigError } from '@core/services';
import * as security from '@core/security';

describe('sanitize', () => {
  it('escapes HTML', () => {
    expect(security.escapeHtml('<img src=x onerror="a()">&\'')).toBe(
      '&lt;img src=x onerror=&quot;a()&quot;&gt;&amp;&#39;',
    );
  });

  it('strips tags', () => {
    expect(security.stripTags('Hi <b>there</b><script>x()</script>')).toBe('Hi therex()');
  });

  it.each([
    ['https://example.com/a?b=1', 'https://example.com/a?b=1'],
    ['/relative/path', '/relative/path'],
    ['mailto:a@b.co', 'mailto:a@b.co'],
    ['javascript:alert(1)', '#'],
    ['  JaVaScRiPt:alert(1)', '#'],
    ['java\nscript:alert(1)', '#'],
    ['data:text/html;base64,AAAA', '#'],
    ['//evil.test/x', '#'],
    ['', '#'],
  ])('sanitizeUrl(%j)', (input, expected) => {
    expect(security.sanitizeUrl(input)).toBe(expected);
  });

  it('sanitises file names', () => {
    expect(security.sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(security.sanitizeFilename('C:\\temp\\a<b>.png')).toBe('ab.png');
    expect(security.sanitizeFilename('...')).toBe('file');
  });

  it('parses JSON safely', () => {
    expect(security.safeJsonParse('{bad', { x: 1 })).toEqual({ x: 1 });
    expect(security.safeJsonParse('{"a":1}')).toEqual({ a: 1 });
  });
});

describe('client secret detection', () => {
  it('flags server-side secrets with the VITE_ prefix', () => {
    const env = {
      VITE_SUPABASE_ANON_KEY: 'ok',
      VITE_SERVICE_ROLE_KEY: 'bad',
      VITE_MPESA_CLIENT_SECRET: 'bad',
      OTHER_SECRET: 'x',
    };
    expect(security.findExposedSecrets(env).sort()).toEqual([
      'VITE_MPESA_CLIENT_SECRET',
      'VITE_SERVICE_ROLE_KEY',
    ]);
  });

  it('ignores empty values and throws a ConfigError otherwise', () => {
    expect(() => security.assertNoClientSecrets({ VITE_SERVICE_ROLE_KEY: '' })).not.toThrow();
    expect(() => security.assertNoClientSecrets({ VITE_SERVICE_ROLE_KEY: 'x' })).toThrow(
      ConfigError,
    );
  });
});
