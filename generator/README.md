# Generator

A one-way, fresh-start tool that assembles the core and selected modules into a new independent project. A thin prototype arrives in Phase 4b; Phase 11 added presets (`--preset`, `--presets`), `--dry-run` and `--list --json`.

## Presets

`generator/presets.json` names ready-made module sets: `minimal`, `content-site`, `business` and `full`. Combine them with `--modules`; missing dependencies are added after you confirm (or with `--yes`).

```bash
npm run generate -- --presets
npm run generate -- --name "Shop" --preset business --dest ../shop --yes
npm run generate -- --name "Shop" --preset business --dry-run
```
