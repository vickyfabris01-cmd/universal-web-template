// @ts-check
/**
 * Email adapter interface. Sending needs secrets, so real delivery happens in a Cloudflare Worker;
 * the browser-side adapter only calls it.
 *
 * @typedef {object} EmailMessage
 * @property {string|string[]} to
 * @property {string} subject
 * @property {string} [text]
 * @property {string} [html]
 * @property {string} [replyTo]
 * @property {Record<string, string>} [tags]
 * @typedef {{id: string}} EmailResult
 * @typedef {{name: string, send: (message: EmailMessage) => Promise<EmailResult>}} EmailAdapter
 */
import { ConfigError, ValidationError } from '@core/services';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** @param {any} message @returns {Record<string, string>} */
export function validateEmailMessage(message) {
  /** @type {Record<string, string>} */
  const errors = {};
  const recipients = Array.isArray(message?.to) ? message.to : [message?.to];
  if (recipients.length === 0 || recipients.some((r) => typeof r !== 'string' || !EMAIL.test(r)))
    errors.to = 'Enter at least one valid recipient address.';
  if (typeof message?.subject !== 'string' || message.subject.trim() === '')
    errors.subject = 'A subject is required.';
  if (!message?.text && !message?.html) errors.body = 'Provide text or html content.';
  if (message?.replyTo && !EMAIL.test(message.replyTo))
    errors.replyTo = 'Reply-to must be a valid address.';
  return errors;
}

/** @param {{name: string, send: Function}} impl @returns {Readonly<EmailAdapter>} */
export function defineEmailAdapter(impl) {
  if (!impl || typeof impl.name !== 'string')
    throw new ConfigError('defineEmailAdapter: "name" is required.');
  if (typeof impl.send !== 'function')
    throw new ConfigError(`Email adapter "${impl.name}" must implement send().`);
  return Object.freeze({
    name: impl.name,
    async send(/** @type {EmailMessage} */ message) {
      const errors = validateEmailMessage(message);
      if (Object.keys(errors).length) throw new ValidationError(errors);
      return impl.send(message);
    },
  });
}

/** Stores messages instead of sending them. Use in development and tests. */
export function createMemoryEmailAdapter() {
  /** @type {(EmailMessage & {id: string})[]} */
  const outbox = [];
  const adapter = defineEmailAdapter({
    name: 'memory',
    async send(message) {
      const id = `mail_${outbox.length + 1}`;
      outbox.push({ ...message, id });
      return { id };
    },
  });
  return Object.freeze({ ...adapter, outbox });
}

/**
 * Calls a Worker endpoint that sends the email with your provider (Resend, Mailgun, SES...).
 * @param {{http: {post: Function}, endpoint?: string}} options
 */
export function createWorkerEmailAdapter({ http, endpoint = '/api/email/send' }) {
  return defineEmailAdapter({ name: 'worker', send: (message) => http.post(endpoint, message) });
}
