#!/usr/bin/env bash
# Proves the generator works end to end: builds a project from this template, then runs that
# project's own lint, type check, tests and production build. Uses this repo's node_modules
# (symlinked) so it needs no second install.
# Usage: bash scripts/verify-generated.sh [module,list]   (default: every module)
set -euo pipefail
cd "$(dirname "$0")/.."

MODULES="${1:-$(find modules -mindepth 1 -maxdepth 1 -type d -not -name '.*' -not -name '_*' -printf '%f\n' | sort | paste -sd, -)}"
DEST="$(mktemp -d)/verify-app"

node generator/cli.js --name "Verify App" --modules "$MODULES" --dest "$DEST" --yes --no-git
ln -s "$PWD/node_modules" "$DEST/node_modules"
cd "$DEST"
npm run lint
npm run typecheck
npm test
npm run build
test -f dist/health.json
echo "Generated project verified: $MODULES"
rm -rf "$(dirname "$DEST")"
