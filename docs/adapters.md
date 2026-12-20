# Adapters (Phase 4)

Adapters exist only where providers realistically differ between projects: **payments, email, storage**. The database and authentication use Supabase directly.

Browsers cannot hold secrets, so real sending, charging and R2 access happen in **Cloudflare Workers**. The browser-side adapters either call those Workers or work entirely in the browser (Supabase Storage with row-level policies).

## Payments (`@adapters/payments`)

Amounts are integers in the minor unit (`amountMinor: 15000` = KES 150.00).

```js
const payments = definePaymentAdapter({ name, capabilities: { refunds, webhooks }, initiate(req), getStatus(id), refund?(args) });
await payments.initiate({ amountMinor: 15000, currency: 'KES', reference: 'INV-1042', customer: { phone } });
// -> { id, status: 'pending' | 'succeeded' | 'failed' | 'cancelled' | 'refunded', providerRef?, redirectUrl?, instructions? }
```

`definePaymentAdapter` validates requests before they reach the provider, rejects invalid statuses coming back, and gives a friendly error for unsupported refunds. Included: `createMemoryPaymentAdapter()` (tests and development) and `createWorkerPaymentAdapter({ http, provider })` (calls `POST /api/payments/initiate`, `GET /api/payments/:id`, `POST /api/payments/:id/refund`). Provider-specific code (M-Pesa) arrives with the Payment Provider Integrations module.

## Email (`@adapters/email`)

```js
const email = defineEmailAdapter({ name, send(message) });
await email.send({ to, subject, text, html, replyTo, tags });   // -> { id }
```

Included: `createMemoryEmailAdapter()` (keeps an `outbox`) and `createWorkerEmailAdapter({ http })` (`POST /api/email/send`).

## Storage (`@adapters/storage`)

A project declares named buckets and maps each to a provider. Several providers work at once.

```js
// core/config/app.config.js
storage: { buckets: {
  avatars:  { provider: 'supabase', bucket: 'avatars',  public: true },
  invoices: { provider: 'supabase', bucket: 'invoices' },           // private: signed URLs
  media:    { provider: 'r2',       bucket: 'media',    public: true },
} }

// in a module
const media = getStorage().get('media');                 // from @adapters/storage/runtime.js
const ref = await media.upload(buildObjectPath(file.name), file, { contentType: file.type });
// ref = { bucket: 'media', path: '2026/05/ab12cd34-photo.jpg' }  <- store this on the file record
const url = await media.getUrl(ref.path);
```

- Modules call `storage.get(bucketName)`, never a provider. File records store the bucket name next to the path, so files from different providers live side by side.
- `createStorage` fails at start-up if a bucket names a provider that is not configured, and `get()` fails clearly for unknown buckets.
- Providers: `createSupabaseStorageProvider` (public buckets give public URLs; private ones signed URLs), `createWorkerStorageProvider` (R2 through a Worker; endpoints listed in its source), `createMemoryStorageProvider` (tests). Add a provider in `adapters/storage/runtime.js`.
- Supabase buckets need their own policies; see `user_management_002_avatar_storage.sql` for the pattern (per-user folders).

## Writing a new adapter implementation

1. Implement the interface (`define*Adapter` checks it).
2. Never put secrets in `VITE_*` variables; put them in Worker secrets.
3. Add tests with the memory adapter as the model: validation errors, success, provider failure.
