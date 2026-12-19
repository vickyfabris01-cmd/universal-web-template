#!/usr/bin/env bash
# One-time setup on a fresh Linux Mint machine (Node 20+ and Git already installed).
set -euo pipefail
cd "$(dirname "$0")/.."

node_major="$(node -p "process.versions.node.split('.')[0]")"
if [ "$node_major" -lt 20 ]; then
  echo "Node 20 or newer is required (found $(node -v)). See docs/setup.md." >&2
  exit 1
fi

npm install
[ -f .env ] || cp .env.example .env
bash scripts/install-hooks.sh
echo "Setup complete. Run 'npm run dev' to start."
