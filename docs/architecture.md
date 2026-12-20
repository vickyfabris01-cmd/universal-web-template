# Architecture

Universal Web Foundation has three parts:

| Part            | Location     | Purpose                                                         |
| --------------- | ------------ | --------------------------------------------------------------- |
| Core foundation | `core/`      | Shared infrastructure and the design system                     |
| Modules         | `modules/`   | Optional features, each independent, versioned and tested       |
| Generator       | `generator/` | Assembles core + chosen modules into a new, independent project |

The separation between core, modules, tests and generator must be preserved.

## Key decisions

- **Supabase is used directly** for database and auth. Row-level security and Supabase Auth are tied to PostgreSQL, so abstracting them would not pay for itself.
- **Adapters only where providers really vary:** payments, email and storage (`adapters/`).
- **Multi-provider storage:** a project declares named buckets and maps each to a provider. Modules ask for a bucket by name, never a provider.
- **JSDoc types from the start.** Contract and logic files start with `// @ts-check`; `npm run typecheck` runs the TypeScript compiler over them. No TypeScript conversion needed.
- **English only; no multi-tenancy; no template-update mechanism.** The generator is a one-way fresh-start tool.
- **Roles are data, not code.** Business models (school, rental, shop) are expressed as configurable roles and ordinary data relationships.

## Layers inside the core

```
UI (core/ui)  ->  pages/hooks  ->  services (core/services)  ->  database (core/database) / http
                         \-> routing (core/routing)  \-> config (core/config)
security (core/security) and logging (core/logging) are usable from every layer.
```

- Presentation never talks to Supabase directly; it calls services.
- Services throw typed `AppError`s; the UI turns them into friendly messages with `getUserMessage`.
- Access control is enforced in three places: route guards (UX), services, and database row-level security (the real boundary).

## Core folders

| Folder          | Contents                                                       |
| --------------- | -------------------------------------------------------------- |
| `core/app`      | Entry point, providers, error boundary, demo pages             |
| `core/config`   | App config and validated environment variables                 |
| `core/routing`  | Route definitions, registry, guards, router factory            |
| `core/database` | Supabase client, query helpers, table service, core migrations |
| `core/services` | Errors, HTTP client, validation rules                          |
| `core/security` | Sanitisation helpers, client-secret detection                  |
| `core/logging`  | Levelled logger with redaction                                 |
| `core/ui`       | Design tokens, components, layouts, themes                     |
| `core/types`    | Shared JSDoc typedefs                                          |

## Modules at run time

`core/app/installedModules.js` discovers `modules/*/index.js`. `registerModules()` orders them by `dependsOn`, registers routes (into the route registry, optionally mounted under a core route id), permissions (into the permission registry) and slots; `AppProviders` nests their providers in the same order. Access flows through one context: Authentication supplies the user, Roles adds `can()`, and route guards read it.

## Generated projects

`npm run generate` copies the core, adapters, tooling and only the selected modules (plus dependencies) into a new folder, applies the project's name and brand, merges module packages and env variables, writes database migrations to `supabase/migrations/` in dependency order, records versions in `uwf.manifest.json` and starts a fresh Git repository. Nothing links the project back to the template.
