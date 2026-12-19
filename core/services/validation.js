// @ts-check
/**
 * Small, dependency-free validation. A schema maps field names to lists of rules;
 * a rule is a function returning an error message, or null/undefined when valid.
 *
 * @typedef {(value: any, values: Record<string, any>) => string|null|undefined} Rule
 * @typedef {Record<string, Rule[]>} Schema
 */
import { ValidationError } from './errors.js';

const isEmpty = (/** @type {any} */ v) =>
  v === undefined ||
  v === null ||
  (typeof v === 'string' && v.trim() === '') ||
  (Array.isArray(v) && v.length === 0);

export const rules = {
  /** @param {string} [message] @returns {Rule} */
  required:
    (message = 'This field is required.') =>
    (v) =>
      isEmpty(v) ? message : null,
  /** @param {string} [message] @returns {Rule} */
  email:
    (message = 'Enter a valid email address.') =>
    (v) =>
      isEmpty(v) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)) ? null : message,
  /** @param {number} n @param {string} [message] @returns {Rule} */
  minLength: (n, message) => (v) =>
    isEmpty(v) || String(v).length >= n ? null : (message ?? `Use at least ${n} characters.`),
  /** @param {number} n @param {string} [message] @returns {Rule} */
  maxLength: (n, message) => (v) =>
    isEmpty(v) || String(v).length <= n ? null : (message ?? `Use at most ${n} characters.`),
  /** @param {RegExp} re @param {string} [message] @returns {Rule} */
  pattern:
    (re, message = 'This value is not in the expected format.') =>
    (v) =>
      isEmpty(v) || re.test(String(v)) ? null : message,
  /** @param {number} n @param {string} [message] @returns {Rule} */
  min: (n, message) => (v) =>
    isEmpty(v) || Number(v) >= n ? null : (message ?? `Enter a value of at least ${n}.`),
  /** @param {number} n @param {string} [message] @returns {Rule} */
  max: (n, message) => (v) =>
    isEmpty(v) || Number(v) <= n ? null : (message ?? `Enter a value of at most ${n}.`),
  /** @param {string} otherField @param {string} [message] @returns {Rule} */
  matches:
    (otherField, message = 'The values do not match.') =>
    (v, values) =>
      v === values[otherField] ? null : message,
};

/**
 * @param {Record<string, any>} values
 * @param {Schema} schema
 * @returns {{valid: boolean, errors: Record<string, string>}} First error per field.
 */
export function validate(values, schema) {
  /** @type {Record<string, string>} */
  const errors = {};
  for (const [field, fieldRules] of Object.entries(schema)) {
    for (const rule of fieldRules) {
      const message = rule(values[field], values);
      if (message) {
        errors[field] = message;
        break;
      }
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Throws ValidationError when invalid; otherwise returns the values. */
export function validateOrThrow(values, schema) {
  const { valid, errors } = validate(values, schema);
  if (!valid) throw new ValidationError(errors);
  return values;
}
