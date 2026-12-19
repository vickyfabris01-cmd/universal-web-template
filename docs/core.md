# Core foundation (Phase 2)

Import from folder entry points: `@core/config`, `@core/services`, `@core/security`, `@core/logging`, `@core/database`, `@core/routing`, `@core/app`.

## Configuration (`core/config`)

- `appConfig` (`app.config.js`): name, brand, theme, features, routing paths, SEO defaults. Edit per project or build one with `createConfig(overrides)`.
- Environment: `loadEnv()` validates variables without throwing (the entry point shows a clear "Configuration problem" screen); `getEnv()` returns validated values or throws `ConfigError`. Supabase variables must be set together. Add new variables in `envSchema` and `.env.example`.

## Services (`core/services`)

- Typed errors: `AppError`, `ConfigError`, `ValidationError`, `NetworkError`, `HttpError`, `DatabaseError`. Show `getUserMessage(error)` to users and never `error.message`.
- `createHttpClient({ baseUrl, getHeaders, timeoutMs })`: JSON requests, timeouts, typed failures. Used for Cloudflare Workers and third-party APIs.
- `validate(values, schema)` with `rules.required/email/minLength/...`; `validateOrThrow` for services.

## Database (`core/database`)

See `core/database/README.md`. Services call `runQuery` or `createTableService`; components never call Supabase.

## Routing (`core/routing`)

- Routes are plain objects (`RouteDef`) with `access` (`public` | `protected` | `guest`), optional `permission`, `nav` metadata and lazy `component` loaders.
- Core and modules register routes in `routeRegistry` (`routeRegistry.add('billing', [...])`); the router and navigation menus are both built from it.
- `RouteGuard` redirects by access rules. The Authentication and Roles modules supply real values through `AccessProvider`; until then everyone is anonymous. Guards are UX only; services and row-level security enforce access.

## Security (`core/security`)

`sanitizeUrl`, `escapeHtml`, `stripTags`, `sanitizeFilename`, `safeJsonParse`, and `assertNoClientSecrets` (the app refuses to start if a `VITE_*` variable looks like a server secret). Rules: secrets live in Cloudflare Workers secrets only; every table has RLS; validate on both client and server.

## Logging (`core/logging`)

`logger.child({ module })` with levels and automatic redaction of passwords, tokens, keys and cards. Silent in tests, `debug` in development, `warn` in production (override with `VITE_LOG_LEVEL`). Add sinks (for example error reporting) via `createLogger`.

## Lifecycle

`npm run dev`, `npm run build` (emits `dist/health.json` as the health-check URL), `npm run preview`. Environments are separated by `.env` files and `VITE_APP_ENV`. Deploy `dist/` to Cloudflare Pages with SPA fallback routing.
