#!/usr/bin/env bash
# Full quality gate: lint, type contracts, tests, production build.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run lint
npm run typecheck
npm test
npm run build
echo "All checks passed."
