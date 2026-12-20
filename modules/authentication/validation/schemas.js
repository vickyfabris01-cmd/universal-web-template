// @ts-check
import { rules } from '@core/services';
import { authConfig } from '../config.js';

const strongPassword = () =>
  rules.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Use at least one letter and one number.');

export const passwordRules = (min = authConfig.minPasswordLength) => [
  rules.required('Enter a password.'),
  rules.minLength(min, `Use at least ${min} characters.`),
  strongPassword(),
];

export const signInSchema = {
  email: [rules.required('Enter your email address.'), rules.email()],
  password: [rules.required('Enter your password.')],
};

export const signUpSchema = {
  fullName: [rules.required('Enter your name.'), rules.maxLength(100)],
  email: [rules.required('Enter your email address.'), rules.email()],
  password: passwordRules(),
  confirm: [
    rules.required('Repeat your password.'),
    rules.matches('password', 'The passwords do not match.'),
  ],
};

export const forgotPasswordSchema = {
  email: [rules.required('Enter your email address.'), rules.email()],
};

export const newPasswordSchema = {
  password: passwordRules(),
  confirm: [
    rules.required('Repeat your password.'),
    rules.matches('password', 'The passwords do not match.'),
  ],
};
