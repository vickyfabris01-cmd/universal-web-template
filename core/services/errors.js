// @ts-check
/**
 * Typed errors used across the core. Services throw these; the UI turns them into
 * friendly text with getUserMessage().
 */

export const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export class AppError extends Error {
  /**
   * @param {string} message Developer-facing message.
   * @param {{code?: string, status?: number, cause?: unknown, details?: unknown, userMessage?: string}} [options]
   */
  constructor(message, options = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = new.target.name;
    this.code = options.code ?? 'app_error';
    this.status = options.status;
    this.details = options.details;
    /** @type {string|undefined} */
    this.userMessage = options.userMessage;
  }
}

export class ConfigError extends AppError {
  /** @param {string} message @param {{details?: unknown, cause?: unknown}} [options] */
  constructor(message, options = {}) {
    super(message, {
      ...options,
      code: 'config_error',
      userMessage: 'This app is not configured correctly. Please contact the administrator.',
    });
  }
}

export class ValidationError extends AppError {
  /**
   * @param {Record<string, string>} fields Field name to error message.
   * @param {string} [message]
   */
  constructor(fields, message = 'Validation failed') {
    super(message, {
      code: 'validation_error',
      status: 422,
      details: fields,
      userMessage: 'Please check the highlighted fields and try again.',
    });
    this.fields = fields;
  }
}

export class NetworkError extends AppError {
  /** @param {string} message @param {{cause?: unknown, timeout?: boolean}} [options] */
  constructor(message, options = {}) {
    super(message, {
      code: options.timeout ? 'timeout' : 'network_error',
      cause: options.cause,
      userMessage: options.timeout
        ? 'The request took too long. Please try again.'
        : "We couldn't reach the server. Check your connection and try again.",
    });
  }
}

/** @param {number} status */
function httpUserMessage(status) {
  if (status === 401) return 'Please sign in to continue.';
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find what you were looking for.";
  if (status === 409) return 'That conflicts with something that already exists.';
  if (status === 422 || status === 400) return 'Please check your input and try again.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return 'Something went wrong on our side. Please try again.';
  return GENERIC_MESSAGE;
}

export class HttpError extends AppError {
  /** @param {number} status @param {unknown} [body] @param {string} [message] */
  constructor(status, body, message) {
    super(message ?? `HTTP ${status}`, {
      code: 'http_error',
      status,
      details: body,
      userMessage: httpUserMessage(status),
    });
    this.body = body;
  }
}

/** @typedef {'conflict'|'reference'|'required'|'permission'|'not_found'|'unknown'} DatabaseErrorKind */

/** @type {Record<DatabaseErrorKind, string>} */
const databaseMessages = {
  conflict: 'That record already exists.',
  reference: 'That record is linked to other data and cannot be changed this way.',
  required: 'Some required information is missing.',
  permission: "You don't have permission to do that.",
  not_found: "We couldn't find that record.",
  unknown: GENERIC_MESSAGE,
};

export class DatabaseError extends AppError {
  /**
   * @param {string} message
   * @param {{kind?: DatabaseErrorKind, dbCode?: string, cause?: unknown}} [options]
   */
  constructor(message, options = {}) {
    const kind = options.kind ?? 'unknown';
    super(message, {
      code: 'database_error',
      cause: options.cause,
      details: { dbCode: options.dbCode },
      userMessage: databaseMessages[kind],
    });
    this.kind = kind;
    this.dbCode = options.dbCode;
  }
}

/** @param {unknown} error @returns {AppError} */
export function toAppError(error) {
  if (error instanceof AppError) return error;
  if (error instanceof Error) return new AppError(error.message, { cause: error });
  return new AppError(typeof error === 'string' ? error : 'Unknown error', { cause: error });
}

/** @param {unknown} error @returns {string} */
export function getUserMessage(error) {
  return toAppError(error).userMessage ?? GENERIC_MESSAGE;
}
