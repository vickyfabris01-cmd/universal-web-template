#!/usr/bin/env bash
# Points Git at the versioned hooks in scripts/hooks.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -d .git ]; then
  git config core.hooksPath scripts/hooks
  chmod +x scripts/hooks/*
  echo "Git hooks installed (core.hooksPath = scripts/hooks)."
else
  echo "Not a Git repository; skipping hook installation."
fi
