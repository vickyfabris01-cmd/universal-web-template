# Universal Web Foundation

A reusable foundation for starting new websites and web applications quickly: a **core**, a set of independent **modules**, and a **generator** that assembles them into fresh, independent projects.

Stack: React + Vite, Tailwind CSS, React Router, Supabase (PostgreSQL + Auth, used directly), Cloudflare Pages/Workers. JavaScript with JSDoc types. English only.

## Quick start (Linux Mint)

```bash
bash scripts/setup.sh   # see docs/setup.md for Node/nvm install
npm run dev
```

Then open `/` (public site demo), `/components` (design system) and `/app` (dashboard shell demo).

## Scripts

| Command                   | What it does                                       |
| ------------------------- | -------------------------------------------------- |
| `npm run dev`             | Start the dev server                               |
| `npm run build`           | Production build (also emits `health.json`)        |
| `npm test`                | Unit and component tests (Vitest)                  |
| `npm run typecheck`       | Check JSDoc contracts with the TypeScript compiler |
| `npm run lint` / `format` | ESLint / Prettier                                  |
| `npm run check`           | Everything above, as one gate                      |

## Status

Phases 1-5 complete: repository, core, design system, module architecture, generator prototype and the identity modules (authentication, roles-permissions, user-management, user-settings). See [docs/roadmap.md](docs/roadmap.md).

Phases 6 to 8: content, audit, settings, media, notifications, contact inbox, products, orders, payments (manual).

## Documentation

- [Architecture](docs/architecture.md)
- [Core foundation](docs/core.md)
- [Design system](docs/design-system.md)
- [Building modules](docs/modules.md)
- [Adapters](docs/adapters.md)
- [Conventions](docs/conventions.md)
- [Versioning](docs/versioning.md)
- [Setup](docs/setup.md)
- [Roadmap](docs/roadmap.md)
