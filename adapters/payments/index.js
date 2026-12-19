// @ts-check
/**
 * Payment adapter interface. Modules call this interface; a project plugs in M-Pesa, Stripe, etc.
 * Amounts are integers in the currency's minor unit (cents) to avoid rounding errors.
 *
 * @typedef {'pending'|'succeeded'|'failed'|'cancelled'|'refunded'} PaymentStatus
 * @typedef {object} PaymentRequest
 * @property {number} amountMinor           Positive integer, e.g. 15000 for KES 150.00
 * @property {string} currency              ISO 4217 code, e.g. "KES"
 * @property {string} reference             Your own unique reference (invoice number)
 * @property {string} [description]
 * @property {{phone?: string, email?: string, name?: string}} [customer]
 * @property {Record<string, string>} [metadata]
 * @typedef {object} PaymentResult
 * @property {string} id                    Adapter-level payment id
 * @property {PaymentStatus} status
 * @property {string} [providerRef]         The provider's own reference
 * @property {string} [redirectUrl]         Send the user here to finish paying (card gateways)
 * @property {string} [instructions]        Text to show (for example "Approve the prompt on your phone")
 * @typedef {object} PaymentAdapter
 * @property {string} name
 * @property {{refunds: boolean, webhooks: boolean}} capabilities
 * @property {(request: PaymentRequest) => Promise<PaymentResult>} initiate
 * @property {(id: string) => Promise<PaymentResult>} getStatus
 * @property {(args: {paymentId: string, amountMinor?: number, reason?: string}) => Promise<PaymentResult>} refund
 */
import { AppError, ConfigError, ValidationError } from '@core/services';

export const PAYMENT_STATUSES = ['pending', 'succeeded', 'failed', 'cancelled', 'refunded'];

/** @param {any} request @returns {Record<string, string>} field errors (empty when valid) */
export function validatePaymentRequest(request) {
  /** @type {Record<string, string>} */
  const errors = {};
  if (!Number.isInteger(request?.amountMinor) || request.amountMinor <= 0)
    errors.amountMinor = 'Amount must be a positive whole number of minor units.';
  if (!/^[A-Z]{3}$/.test(request?.currency ?? ''))
    errors.currency = 'Currency must be a 3-letter ISO code such as KES.';
  if (typeof request?.reference !== 'string' || request.reference.trim() === '')
    errors.reference = 'A reference is required.';
  return errors;
}

/**
 * Validates an adapter implementation and fills in defaults, so modules can rely on the full interface.
 * @param {Partial<PaymentAdapter> & {name: string, initiate: Function, getStatus: Function}} impl
 * @returns {Readonly<PaymentAdapter>}
 */
export function definePaymentAdapter(impl) {
  if (!impl || typeof impl.name !== 'string')
    throw new ConfigError('definePaymentAdapter: "name" is required.');
  for (const method of ['initiate', 'getStatus']) {
    if (typeof (/** @type {any} */ (impl)[method]) !== 'function')
      throw new ConfigError(`Payment adapter "${impl.name}" must implement ${method}().`);
  }
  const capabilities = { refunds: false, webhooks: false, ...impl.capabilities };
  /** @param {PaymentResult} result */
  const checked = (result) => {
    if (!result || !PAYMENT_STATUSES.includes(result.status))
      throw new AppError(`Payment adapter "${impl.name}" returned an invalid status.`, {
        code: 'adapter_error',
      });
    return result;
  };
  return Object.freeze({
    name: impl.name,
    capabilities,
    async initiate(/** @type {PaymentRequest} */ request) {
      const errors = validatePaymentRequest(request);
      if (Object.keys(errors).length) throw new ValidationError(errors);
      return checked(await impl.initiate(request));
    },
    async getStatus(/** @type {string} */ id) {
      return checked(await impl.getStatus(id));
    },
    async refund(/** @type {any} */ args) {
      if (!capabilities.refunds || typeof impl.refund !== 'function') {
        throw new AppError(`Payment adapter "${impl.name}" does not support refunds.`, {
          code: 'unsupported',
          userMessage: 'Refunds are not available for this payment method.',
        });
      }
      return checked(await impl.refund(args));
    },
  });
}

/** In-memory adapter for development and tests. Payments succeed immediately unless autoSucceed is false. */
export function createMemoryPaymentAdapter({ autoSucceed = true } = {}) {
  /** @type {Map<string, PaymentResult & {request: PaymentRequest}>} */
  const payments = new Map();
  let counter = 0;
  const adapter = definePaymentAdapter({
    name: 'memory',
    capabilities: { refunds: true, webhooks: false },
    async initiate(request) {
      const id = `mem_${++counter}`;
      /** @type {PaymentStatus} */
      const status = autoSucceed ? 'succeeded' : 'pending';
      payments.set(id, { id, status, providerRef: `ref_${counter}`, request });
      return { id, status, providerRef: `ref_${counter}` };
    },
    async getStatus(id) {
      const p = payments.get(id);
      if (!p) throw new AppError(`Unknown payment ${id}`, { code: 'not_found', status: 404 });
      return { id: p.id, status: p.status, providerRef: p.providerRef };
    },
    async refund({ paymentId }) {
      const p = payments.get(paymentId);
      if (!p)
        throw new AppError(`Unknown payment ${paymentId}`, { code: 'not_found', status: 404 });
      p.status = 'refunded';
      return { id: p.id, status: p.status, providerRef: p.providerRef };
    },
  });
  return Object.freeze({
    ...adapter,
    payments,
    /** Test helper: move a pending payment to a new status. @param {string} id @param {PaymentStatus} status */
    settle(id, status) {
      const p = payments.get(id);
      if (p) p.status = status;
    },
  });
}

/**
 * Talks to a Cloudflare Worker that holds the provider secrets (the browser never sees them).
 * Expected endpoints: POST {base}/initiate, GET {base}/{id}, POST {base}/{id}/refund.
 * @param {{http: {get: Function, post: Function}, provider: string, basePath?: string, refunds?: boolean}} options
 */
export function createWorkerPaymentAdapter({
  http,
  provider,
  basePath = '/api/payments',
  refunds = false,
}) {
  return definePaymentAdapter({
    name: provider,
    capabilities: { refunds, webhooks: false },
    initiate: (request) => http.post(`${basePath}/initiate`, { provider, ...request }),
    getStatus: (id) => http.get(`${basePath}/${encodeURIComponent(id)}`),
    refund: ({ paymentId, ...rest }) =>
      http.post(`${basePath}/${encodeURIComponent(paymentId)}/refund`, rest),
  });
}
