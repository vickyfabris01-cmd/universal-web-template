# Versioning policy

Format `MAJOR.MINOR.PATCH` (for example `1.4.2`).

- **Patch:** bug fixes only.
- **Minor:** new features that do not break existing module contracts.
- **Major:** any change that breaks a module's manifest, interface or database schema.
- **Separate versions:** the core and every module are versioned independently.
- **Compatibility:** each `module.json` declares the core versions it works with (for example `>=1.2.0 <2.0.0`). The generator refuses mismatched versions.
- **Releases:** Git tags on the master repository (`core-v1.2.0`, `auth-v1.0.3`), each with a short changelog entry.
- **Migrations:** numbered per module (`auth_001`, `auth_002`) and never edited after release. Fixes go in a new migration.
- **Records:** each generated project records the versions it was built from (reference only, there is no update mechanism).

The core version lives in `core/core.json`.
