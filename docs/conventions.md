# Coding and documentation conventions

## Code

- JavaScript (ES modules) with JSDoc types. Start logic, config and contract files with `// @ts-check`.
- React function components, one component per file, `PascalCase.jsx`. Everything else is `camelCase.js`.
- Folder `index.js` files are the public API. Import from the folder (`@core/services`), not deep paths, across boundaries.
- Aliases: `@core`, `@modules`, `@adapters`.
- No business rules in components: put them in services or hooks.
- Throw `AppError` subclasses, never bare strings. Log through `@core/logging`, never `console.*`.
- Never put secrets in `VITE_*` variables or in the repo.
- Formatting is Prettier; linting is ESLint. Run `npm run format` before committing.

## Tests

- Vitest + React Testing Library. Core and adapter tests live in `tests/` mirroring the source tree (`tests/core/...`, `tests/adapters/...`). Module tests live inside the module (`modules/<name>/tests/`) so they travel with it. Cross-module tests are in `tests/integration/`.
- Import test helpers from `vitest` explicitly (no globals).
- A feature is done when its tests pass. Security-relevant code gets negative tests.

## Git

- Branch `main` is always green. Small commits, imperative messages: `Add pagination component`.
- Release tags: `core-v1.2.0`, `auth-v1.0.3`. Update `CHANGELOG.md` with each release.
- The pre-commit hook runs lint, typecheck and tests.

## Documentation

- Each core folder and module has a short README or `docs/` page: purpose, public API, configuration, example.
- Each phase ends with its docs written (see docs/roadmap.md).

## UI copy

Sentence case, active voice, buttons say what they do ("Save changes"), errors say what happened and how to fix it.
