# Roadmap

A phase is complete only when its deliverable exists, its tests pass and its documentation is written.

| Phase | Scope                                                                    | Status |
| ----- | ------------------------------------------------------------------------ | ------ |
| 1     | Project establishment: repo, tooling, conventions                        | Done   |
| 2     | Core foundation: config, routing, services, database, security, logging  | Done   |
| 3     | Design system: tokens, components, layouts, themes                       | Done   |
| 4     | Module architecture: structure, manifests, contracts, adapter interfaces | Next   |
| 4b    | Generator prototype (2-3 modules)                                        |        |
| 5     | Identity and access modules                                              |        |
| 6     | Administration and content modules                                       |        |
| 7     | Communication modules                                                    |        |
| 8     | Financial and business modules                                           |        |
| 9     | Data and reporting modules                                               |        |
| 10    | Integration, testing and documentation                                   |        |
| 11    | Generator completion                                                     |        |

## Status

Phases 1 to 11 are built. Remaining work is outside the phases: run the migrations on a real Supabase project, connect a payment provider through the payments adapter, connect uploads to the storage adapter, and run `npm run e2e` once Playwright browsers are installed (`npx playwright install`).
