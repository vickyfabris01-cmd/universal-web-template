import { describe, expect, it, vi } from 'vitest';
import { createAuthService } from '../services/authService.js';
import { AuthError, toAuthError } from '../services/errors.js';
import { signInSchema, signUpSchema, newPasswordSchema } from '../validation/schemas.js';
import { validate } from '@core/services';

const ok = (data = {}) => ({ data, error: null });
const fail = (message, extra = {}) => ({ data: null, error: { message, ...extra } });

function service(auth) {
  return createAuthService({ getClient: () => ({ auth }), origin: () => 'https://app.test' });
}

describe('error mapping', () => {
  it.each([
    [
      { message: 'Invalid login credentials', code: 'invalid_credentials' },
      'invalid_credentials',
      /don't match/,
    ],
    [{ message: 'Email not confirmed' }, 'email_not_confirmed', /Confirm your email/],
    [{ message: 'User already registered' }, 'already_registered', /already exists/],
    [{ message: 'Password should be at least 6 characters' }, 'weak_password', /stronger password/],
    [{ message: 'x', status: 429 }, 'rate_limited', /Too many/],
    [
      { message: 'Email link is invalid or has expired', code: 'otp_expired' },
      'expired_link',
      /expired/,
    ],
    [
      { message: 'New password should be different from the old password.' },
      'same_password',
      /not used before/,
    ],
    [{ message: 'Auth session missing!' }, 'not_signed_in', /sign in/i],
    [{ message: 'database exploded' }, 'unknown', /try again/],
  ])('maps %j to %s', (error, kind, text) => {
    const e = toAuthError(error);
    expect(e).toBeInstanceOf(AuthError);
    expect(e.kind).toBe(kind);
    expect(e.userMessage).toMatch(text);
  });

  it('never leaks the provider message to users', () => {
    expect(toAuthError({ message: 'internal stack detail' }).userMessage).not.toMatch(/internal/);
    const own = new AuthError('x', { kind: 'rate_limited' });
    expect(toAuthError(own)).toBe(own);
  });
});

describe('createAuthService', () => {
  it('signs in with a trimmed email and returns the session', async () => {
    const signInWithPassword = vi.fn(async () =>
      ok({ user: { id: 'u1' }, session: { access_token: 't' } }),
    );
    const result = await service({ signInWithPassword }).signIn({
      email: ' a@b.co ',
      password: 'pw',
    });
    expect(signInWithPassword).toHaveBeenCalledWith({ email: 'a@b.co', password: 'pw' });
    expect(result.user.id).toBe('u1');
  });

  it('turns failures into AuthErrors', async () => {
    const s = service({ signInWithPassword: async () => fail('Invalid login credentials') });
    await expect(s.signIn({ email: 'a@b.co', password: 'x' })).rejects.toMatchObject({
      kind: 'invalid_credentials',
    });
    const thrower = service({
      signInWithPassword: async () => {
        throw new TypeError('Failed to fetch');
      },
    });
    await expect(thrower.signIn({ email: 'a@b.co', password: 'x' })).rejects.toBeInstanceOf(
      AuthError,
    );
  });

  it('signs up with the name and redirect, and reports when email verification is needed', async () => {
    const signUp = vi.fn(async () => ok({ user: { id: 'u', identities: [{}] }, session: null }));
    const result = await service({ signUp }).signUp({
      email: 'a@b.co',
      password: 'pw1',
      fullName: ' Amina ',
    });
    expect(signUp).toHaveBeenCalledWith({
      email: 'a@b.co',
      password: 'pw1',
      options: { data: { full_name: 'Amina' }, emailRedirectTo: 'https://app.test/login' },
    });
    expect(result.needsEmailVerification).toBe(true);
    const direct = await service({
      signUp: async () => ok({ user: { id: 'u', identities: [{}] }, session: { a: 1 } }),
    }).signUp({ email: 'a@b.co', password: 'pw1' });
    expect(direct.needsEmailVerification).toBe(false);
  });

  it('detects an already registered address (user without identities)', async () => {
    const s = service({
      signUp: async () => ok({ user: { id: 'u', identities: [] }, session: null }),
    });
    await expect(s.signUp({ email: 'a@b.co', password: 'pw1' })).rejects.toMatchObject({
      kind: 'already_registered',
    });
  });

  it('sends reset, resend, update, and sign out calls with the right arguments', async () => {
    const auth = {
      resetPasswordForEmail: vi.fn(async () => ok()),
      resend: vi.fn(async () => ok()),
      updateUser: vi.fn(async () => ok()),
      signOut: vi.fn(async () => ({ error: null })),
    };
    const s = service(auth);
    await s.sendPasswordReset(' a@b.co ');
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('a@b.co', {
      redirectTo: 'https://app.test/reset-password',
    });
    await s.resendVerification('a@b.co');
    expect(auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'a@b.co',
      options: { emailRedirectTo: 'https://app.test/login' },
    });
    await s.updatePassword('newpass1');
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'newpass1' });
    await s.signOut();
    expect(auth.signOut).toHaveBeenCalled();
    await expect(
      service({ signOut: async () => ({ error: { message: 'Auth session missing' } }) }).signOut(),
    ).rejects.toMatchObject({ kind: 'not_signed_in' });
  });

  it('reads the session and unsubscribes cleanly', async () => {
    const unsubscribe = vi.fn();
    const auth = {
      getSession: async () => ok({ session: { user: { id: 'u' } } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe } } })),
    };
    const s = service(auth);
    expect((await s.getSession()).user.id).toBe('u');
    const stop = s.onChange(() => {});
    stop();
    expect(unsubscribe).toHaveBeenCalled();
  });
});

describe('validation schemas', () => {
  it('requires valid sign-in fields', () => {
    expect(validate({ email: 'bad', password: '' }, signInSchema).errors).toMatchObject({
      email: expect.any(String),
      password: expect.any(String),
    });
    expect(validate({ email: 'a@b.co', password: 'x' }, signInSchema).valid).toBe(true);
  });

  it('enforces password strength and matching', () => {
    const base = { fullName: 'A', email: 'a@b.co' };
    expect(
      validate({ ...base, password: 'short1', confirm: 'short1' }, signUpSchema).errors.password,
    ).toMatch(/at least 8/);
    expect(
      validate({ ...base, password: 'onlyletters', confirm: 'onlyletters' }, signUpSchema).errors
        .password,
    ).toMatch(/letter and one number/);
    expect(
      validate({ ...base, password: 'goodpass1', confirm: 'different1' }, signUpSchema).errors
        .confirm,
    ).toMatch(/do not match/);
    expect(
      validate({ ...base, password: 'goodpass1', confirm: 'goodpass1' }, signUpSchema).valid,
    ).toBe(true);
    expect(validate({ password: 'goodpass1', confirm: 'goodpass1' }, newPasswordSchema).valid).toBe(
      true,
    );
  });
});
