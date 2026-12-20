# Changelog

Core and modules are versioned independently (see docs/versioning.md). Each release gets a Git tag and an entry here.

## Phases 4, 4b and 5

- Module architecture: `module.json` contract, `defineModule`, dependency-ordered providers, route mounting, permission registry, header slots.
- Adapter interfaces: payments, email and multi-provider storage (Supabase and Cloudflare R2 through a Worker).
- Generator prototype: module discovery, dependency resolution, version checks, migration ordering, project assembly. `npm run generate`, `npm run new:module`, `scripts/verify-generated.sh`.
- authentication 0.1.0, roles-permissions 0.1.0, user-management 0.1.0, user-settings 0.1.0.

## core 0.1.0

- Phase 1: repository, tooling, conventions and scripts.
- Phase 2: application core (config, routing, services, database, security, logging).
- Phase 3: design system (tokens, components, layouts, themes).
