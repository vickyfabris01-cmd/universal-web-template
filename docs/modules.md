# Building modules (Phase 4)

A module is an optional feature with its own folder, manifest, tests and database migrations. The core never imports a module by name: it discovers installed modules, so a project that does not include one simply does not have it.

## Create one

```bash
npm run new:module -- booking --depends authentication --description "Bookings and availability"
```

This creates `modules/booking/` with a valid `module.json`, `index.js`, README, a starter test and the standard folders. Run `npm test`; the starter test already checks that manifest and code agree.

## Structure

```
modules/<name>/
├── module.json      manifest (see below)
├── index.js         default export: defineModule({...}); also exports the module's public API
├── components/ pages/ hooks/ services/ validation/ permissions/ integrations/
├── database/        numbered SQL migrations
├── tests/           module tests (travel with the module)
├── docs/ README.md
```

Not every folder is needed. Use `@modules/<name>` to import another module's public API (only from modules you declare as dependencies).

## `module.json`

| Field                            | Meaning                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| `name`, `version`, `description` | kebab-case name matching the folder; `MAJOR.MINOR.PATCH`                                        |
| `core`                           | compatible core versions, for example `">=0.1.0 <1.0.0"`                                        |
| `dependencies`                   | other modules with version ranges. The generator adds them and orders everything by them        |
| `packages`                       | npm packages merged into the project's `package.json`                                           |
| `adapters`                       | adapters the project must configure: `payments`, `email`, `storage`                             |
| `database.migrations`            | files in `database/`, named `<module_name>_NNN_description.sql`, numbered from 001 without gaps |
| `env`                            | environment variables: `{ key, required, description }`                                         |
| `routes`                         | full paths with `access` (`public`, `protected`, `guest`) and optional `permission`             |
| `permissions`                    | `{ key, description }` with keys like `users.read`                                              |
| `provides`                       | capability names other modules may rely on                                                      |
| `setup`                          | human steps printed in the generated project's README                                           |

`validateManifest()` (in `generator/lib/manifest.js`) reports every problem at once.

## `index.js`

```js
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  providers: [MyProvider],                       // wrap the app; run in dependency order
  slots: { headerActions: [MyHeaderButton] },    // fill a core extension point
  routes: [
    { mount: 'app', path: 'bookings', access: 'protected', permission: 'bookings.read',
      component: () => import('./pages/BookingsPage.jsx'),
      nav: { label: 'Bookings', icon: 'inbox', order: 60, group: 'Operations' } },
    { mount: 'settings', path: 'booking', component: ..., nav: { label: 'Bookings', area: 'settings', order: 50 } },
  ],
});
```

- `mount: 'app'` puts a route inside the signed-in shell (`/app/...`); `mount: 'settings'` adds a Settings section. Routes without `mount` are top-level.
- `nav` adds a sidebar item (`area: 'app'`, the default) or a settings section (`area: 'settings'`). Items needing a permission are hidden from people without it.
- Providers can build on each other: Authentication supplies who is signed in, Roles adds `can()`. Use `useAccess()` from `@core/routing`.

## Contract test

Every module has a test that calls `checkModuleContract(manifest, definition)`. It fails when the code and `module.json` disagree about name, version, dependencies, permissions or routes. Keep both in step.

## Database rules

- Migrations are numbered per module and **never edited after release**; fix with a new migration.
- Every table enables row-level security in the same file, with explicit policies. `checkMigrationSql()` fails the test otherwise.
- Every `SECURITY DEFINER` function sets `search_path`.
- Use `public.has_permission('x.y')` in policies (from the Roles module); declare the dependency.
- The generator runs migrations in this order: core, then modules by dependency, then by number. A migration may only use tables and functions from earlier ones. An integration test checks this.

## Testing a module

Colocate tests in `modules/<name>/tests/`. Use `createFakeSupabase()` from `@core/testing/fakeSupabase.js` to test services without a database, and inject fake services into providers and pages through props (`service`, `rolesService`...).

## Versioning

See `docs/versioning.md`. Bump the module's version in `module.json` **and** `index.js` reads it from there, so there is one place to change.

## Dependencies chosen in Phase 5

`user-management` depends on both `authentication` and `roles-permissions` (not only authentication): listing and suspending other people is a permissioned action enforced by database policies that call `has_permission()`.

## Modules added in phases 6 to 9

| Module             | Screen                                     | Permission             |
| ------------------ | ------------------------------------------ | ---------------------- |
| content-management | `/app/content`, public `/p/<slug>`         | `content.manage`       |
| audit-log          | `/app/audit`                               | `audit.read`           |
| system-settings    | `/app/system-settings`                     | `settings.manage`      |
| media-library      | `/app/media-library`                       | `media.manage`         |
| notifications      | `/app/notifications`                       | `notifications.manage` |
| contact-messages   | `/app/contact-messages`, public `/contact` | `contact.manage`       |
| products           | `/app/products`                            | `products.manage`      |
| orders             | `/app/orders`                              | `orders.manage`        |
| payments           | `/app/payments`                            | `payments.manage`      |
| reports            | `/app/reports`                             | `reports.read`         |
| data-export        | `/app/data-export`                         | `export.run`           |

Known limits: payments are recorded by hand (no M-Pesa or card integration), media-library stores addresses rather than uploads, and no database rule has been tested against a live Supabase project.
