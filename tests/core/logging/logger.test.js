import { describe, it, expect, vi } from 'vitest';
import { createLogger, createMemorySink, redact } from '@core/logging';

describe('logger', () => {
  it('filters by level', () => {
    const sink = createMemorySink();
    const log = createLogger({ level: 'warn', sinks: [sink] });
    log.debug('d');
    log.info('i');
    log.warn('w');
    log.error('e');
    expect(sink.entries.map((e) => e.level)).toEqual(['warn', 'error']);
  });

  it('merges child context', () => {
    const sink = createMemorySink();
    const log = createLogger({ level: 'debug', sinks: [sink] }).child({ module: 'billing' });
    log.info('paid', { invoice: 7 });
    expect(sink.entries[0].context).toEqual({ module: 'billing', invoice: 7 });
  });

  it('redacts sensitive keys, including nested ones', () => {
    const out = redact({ user: 'a', password: 'p', nested: { apiKey: 'k', token: 't', ok: 1 } });
    expect(out).toEqual({
      user: 'a',
      password: '[REDACTED]',
      nested: { apiKey: '[REDACTED]', token: '[REDACTED]', ok: 1 },
    });
  });

  it('survives circular references and failing sinks', () => {
    const a = {};
    a.self = a;
    expect(() => redact(a)).not.toThrow();
    const bad = vi.fn(() => {
      throw new Error('sink down');
    });
    const log = createLogger({ level: 'debug', sinks: [bad] });
    expect(() => log.info('still fine')).not.toThrow();
  });

  it('records Error objects passed to error()', () => {
    const sink = createMemorySink();
    createLogger({ level: 'error', sinks: [sink] }).error('failed', new Error('boom'));
    expect(sink.entries[0].context.error.message).toBe('boom');
  });

  it('is silent when the level is silent', () => {
    const sink = createMemorySink();
    createLogger({ level: 'silent', sinks: [sink] }).error('x');
    expect(sink.entries).toHaveLength(0);
  });
});
