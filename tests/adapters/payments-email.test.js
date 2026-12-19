import { describe, it, expect, vi } from 'vitest';
import { AppError, ConfigError, ValidationError } from '@core/services';
import {
  createMemoryPaymentAdapter,
  createWorkerPaymentAdapter,
  definePaymentAdapter,
  validatePaymentRequest,
} from '@adapters/payments';
import {
  createMemoryEmailAdapter,
  createWorkerEmailAdapter,
  defineEmailAdapter,
  validateEmailMessage,
} from '@adapters/email';

const request = {
  amountMinor: 15000,
  currency: 'KES',
  reference: 'INV-1',
  customer: { phone: '+254700000000' },
};

describe('payment adapter contract', () => {
  it('validates requests', () => {
    expect(validatePaymentRequest(request)).toEqual({});
    expect(validatePaymentRequest({ ...request, amountMinor: 10.5 }).amountMinor).toBeDefined();
    expect(validatePaymentRequest({ ...request, amountMinor: 0 }).amountMinor).toBeDefined();
    expect(validatePaymentRequest({ ...request, currency: 'kes' }).currency).toBeDefined();
    expect(validatePaymentRequest({ ...request, reference: ' ' }).reference).toBeDefined();
  });

  it('requires a name and the core methods', () => {
    expect(() => definePaymentAdapter({ initiate() {}, getStatus() {} })).toThrow(ConfigError);
    expect(() => definePaymentAdapter({ name: 'x', initiate() {} })).toThrow(/getStatus/);
  });

  it('rejects invalid requests before calling the provider, and invalid provider statuses after', async () => {
    const initiate = vi.fn(async () => ({ id: '1', status: 'weird' }));
    const adapter = definePaymentAdapter({
      name: 'x',
      initiate,
      getStatus: async () => ({ id: '1', status: 'pending' }),
    });
    await expect(adapter.initiate({ ...request, amountMinor: -1 })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(initiate).not.toHaveBeenCalled();
    await expect(adapter.initiate(request)).rejects.toMatchObject({ code: 'adapter_error' });
  });

  it('refuses refunds the provider does not support, with a friendly message', async () => {
    const adapter = definePaymentAdapter({
      name: 'x',
      initiate: async () => ({ id: '1', status: 'pending' }),
      getStatus: async () => ({ id: '1', status: 'pending' }),
    });
    expect(adapter.capabilities).toEqual({ refunds: false, webhooks: false });
    await expect(adapter.refund({ paymentId: '1' })).rejects.toMatchObject({
      code: 'unsupported',
      userMessage: expect.stringMatching(/not available/),
    });
  });

  it('memory adapter: succeeds, looks up, refunds and settles', async () => {
    const adapter = createMemoryPaymentAdapter();
    const paid = await adapter.initiate(request);
    expect(paid.status).toBe('succeeded');
    expect((await adapter.getStatus(paid.id)).status).toBe('succeeded');
    expect((await adapter.refund({ paymentId: paid.id })).status).toBe('refunded');
    await expect(adapter.getStatus('nope')).rejects.toBeInstanceOf(AppError);

    const manual = createMemoryPaymentAdapter({ autoSucceed: false });
    const pending = await manual.initiate(request);
    expect(pending.status).toBe('pending');
    manual.settle(pending.id, 'failed');
    expect((await manual.getStatus(pending.id)).status).toBe('failed');
  });

  it('worker adapter calls the right endpoints', async () => {
    const http = {
      post: vi.fn(async () => ({ id: 'p1', status: 'pending' })),
      get: vi.fn(async () => ({ id: 'p1', status: 'succeeded' })),
    };
    const adapter = createWorkerPaymentAdapter({ http, provider: 'mpesa', refunds: true });
    await adapter.initiate(request);
    expect(http.post).toHaveBeenCalledWith(
      '/api/payments/initiate',
      expect.objectContaining({ provider: 'mpesa', reference: 'INV-1' }),
    );
    expect((await adapter.getStatus('p 1')).status).toBe('succeeded');
    expect(http.get).toHaveBeenCalledWith('/api/payments/p%201');
    await adapter.refund({ paymentId: 'p1', amountMinor: 500 });
    expect(http.post).toHaveBeenLastCalledWith('/api/payments/p1/refund', { amountMinor: 500 });
  });
});

describe('email adapter contract', () => {
  const message = { to: 'a@b.co', subject: 'Hello', text: 'Hi' };

  it('validates messages', () => {
    expect(validateEmailMessage(message)).toEqual({});
    expect(validateEmailMessage({ ...message, to: 'nope' }).to).toBeDefined();
    expect(validateEmailMessage({ ...message, to: [] }).to).toBeDefined();
    expect(validateEmailMessage({ ...message, to: ['a@b.co', 'x@y.zz'] })).toEqual({});
    expect(validateEmailMessage({ ...message, subject: '' }).subject).toBeDefined();
    expect(validateEmailMessage({ to: 'a@b.co', subject: 's' }).body).toBeDefined();
    expect(validateEmailMessage({ ...message, replyTo: 'bad' }).replyTo).toBeDefined();
  });

  it('requires send()', () => {
    expect(() => defineEmailAdapter({ name: 'x' })).toThrow(/send/);
  });

  it('memory adapter records the outbox and rejects invalid mail', async () => {
    const mail = createMemoryEmailAdapter();
    expect(await mail.send(message)).toEqual({ id: 'mail_1' });
    expect(mail.outbox).toHaveLength(1);
    await expect(mail.send({ ...message, to: 'bad' })).rejects.toBeInstanceOf(ValidationError);
    expect(mail.outbox).toHaveLength(1);
  });

  it('worker adapter posts to the endpoint', async () => {
    const http = { post: vi.fn(async () => ({ id: 'x1' })) };
    const mail = createWorkerEmailAdapter({ http });
    await mail.send(message);
    expect(http.post).toHaveBeenCalledWith('/api/email/send', message);
  });
});
