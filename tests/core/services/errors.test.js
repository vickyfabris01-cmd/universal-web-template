import { describe, it, expect } from 'vitest';
import {
  AppError,
  ConfigError,
  DatabaseError,
  HttpError,
  NetworkError,
  ValidationError,
  getUserMessage,
  toAppError,
} from '@core/services';

describe('errors', () => {
  it('keeps class names, codes and causes', () => {
    const cause = new Error('boom');
    const e = new AppError('failed', { code: 'x', cause });
    expect(e.name).toBe('AppError');
    expect(e.code).toBe('x');
    expect(e.cause).toBe(cause);
  });

  it('wraps unknown values', () => {
    expect(toAppError('oops').message).toBe('oops');
    expect(toAppError(new Error('e')).cause).toBeInstanceOf(Error);
    const original = new ConfigError('c');
    expect(toAppError(original)).toBe(original);
  });

  it('gives friendly messages by status', () => {
    expect(getUserMessage(new HttpError(401))).toMatch(/sign in/i);
    expect(getUserMessage(new HttpError(403))).toMatch(/permission/i);
    expect(getUserMessage(new HttpError(500))).toMatch(/our side/i);
    expect(getUserMessage(new NetworkError('x'))).toMatch(/connection/i);
    expect(getUserMessage(new NetworkError('x', { timeout: true }))).toMatch(/too long/i);
    expect(getUserMessage(new DatabaseError('x', { kind: 'conflict' }))).toMatch(/already exists/i);
    expect(getUserMessage(new Error('internal detail'))).not.toMatch(/internal detail/);
  });

  it('exposes validation fields', () => {
    const e = new ValidationError({ email: 'Enter a valid email address.' });
    expect(e.fields.email).toBeDefined();
    expect(e.status).toBe(422);
  });
});
