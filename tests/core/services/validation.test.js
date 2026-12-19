import { describe, it, expect } from 'vitest';
import { rules, validate, validateOrThrow, ValidationError } from '@core/services';

describe('validation', () => {
  const schema = {
    name: [rules.required(), rules.minLength(2)],
    email: [rules.required(), rules.email()],
    password: [rules.required(), rules.minLength(8)],
    confirm: [rules.matches('password', 'Passwords do not match.')],
  };

  it('returns the first error per field', () => {
    const { valid, errors } = validate(
      { name: '', email: 'bad', password: 'short', confirm: 'x' },
      schema,
    );
    expect(valid).toBe(false);
    expect(errors.name).toBe('This field is required.');
    expect(errors.email).toMatch(/valid email/);
    expect(errors.password).toMatch(/at least 8/);
    expect(errors.confirm).toBe('Passwords do not match.');
  });

  it('passes valid input', () => {
    const values = {
      name: 'Amina',
      email: 'a@b.co',
      password: 'longenough',
      confirm: 'longenough',
    };
    expect(validate(values, schema)).toEqual({ valid: true, errors: {} });
  });

  it('skips format rules for empty optional values', () => {
    expect(validate({ email: '' }, { email: [rules.email()] }).valid).toBe(true);
  });

  it('supports number and pattern rules', () => {
    expect(validate({ n: 3 }, { n: [rules.min(5)] }).valid).toBe(false);
    expect(validate({ n: 9 }, { n: [rules.max(5)] }).valid).toBe(false);
    expect(validate({ c: 'ab1' }, { c: [rules.pattern(/^[a-z]+$/)] }).valid).toBe(false);
  });

  it('throws ValidationError from validateOrThrow', () => {
    expect(() => validateOrThrow({}, schema)).toThrow(ValidationError);
  });
});
