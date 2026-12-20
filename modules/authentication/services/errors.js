// @ts-check
import { AppError } from '@core/services';

/** @typedef {'invalid_credentials'|'email_not_confirmed'|'already_registered'|'weak_password'|'rate_limited'|'expired_link'|'same_password'|'not_signed_in'|'unknown'} AuthErrorKind */

/** @type {Record<AuthErrorKind, string>} */
const messages = {
  invalid_credentials: "That email and password don't match. Check them and try again.",
  email_not_confirmed:
    'Confirm your email first. Check your inbox for the link, or request a new one.',
  already_registered: 'An account with that email already exists. Try signing in instead.',
  weak_password:
    'Choose a stronger password with at least 8 characters, including a letter and a number.',
  rate_limited: 'Too many attempts. Wait a few minutes and try again.',
  expired_link: 'This link has expired or was already used. Request a new one.',
  same_password: 'Choose a password you have not used before.',
  not_signed_in: 'Please sign in to continue.',
  unknown: 'We could not complete that. Please try again.',
};

export class AuthError extends AppError {
  /** @param {string} message @param {{kind?: AuthErrorKind, status?: number, cause?: unknown}} [options] */
  constructor(message, options = {}) {
    const kind = options.kind ?? 'unknown';
    super(message, {
      code: 'auth_error',
      status: options.status,
      cause: options.cause,
      userMessage: messages[kind],
    });
    this.kind = kind;
  }
}

/** Maps a Supabase auth error to an AuthError with a plain-language message. @param {any} error */
export function toAuthError(error) {
  if (error instanceof AuthError) return error;
  const text = `${error?.code ?? ''} ${error?.message ?? ''}`.toLowerCase();
  /** @type {AuthErrorKind} */
  let kind = 'unknown';
  if (/invalid_credentials|invalid login credentials/.test(text)) kind = 'invalid_credentials';
  else if (/email_not_confirmed|email not confirmed/.test(text)) kind = 'email_not_confirmed';
  else if (/user_already_exists|already registered|already been registered/.test(text))
    kind = 'already_registered';
  else if (/same_password|different from the old password/.test(text)) kind = 'same_password';
  else if (/weak_password|password should be|password is too/.test(text)) kind = 'weak_password';
  else if (/rate_limit|too many|over_email_send_rate_limit|429/.test(text) || error?.status === 429)
    kind = 'rate_limited';
  else if (/otp_expired|expired|invalid.*(token|link)|session_not_found|refresh_token/.test(text))
    kind = 'expired_link';
  else if (/not authenticated|auth session missing|not_signed_in/.test(text))
    kind = 'not_signed_in';
  return new AuthError(error?.message ?? 'Authentication failed', {
    kind,
    status: error?.status,
    cause: error,
  });
}
