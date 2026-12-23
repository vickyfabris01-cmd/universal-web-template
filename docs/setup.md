# Setup on Linux Mint

## Prerequisites

```bash
sudo apt update && sudo apt install -y git curl build-essential
# Node 20+ via nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
# open a new terminal, then:
nvm install 20 && nvm use 20
node -v && npm -v
```

Recommended VS Code extensions: ESLint, Prettier, Tailwind CSS IntelliSense, EditorConfig.

## First run

```bash
bash scripts/setup.sh      # installs packages, creates .env, installs Git hooks
npm run dev                # http://localhost:5173
npm run check              # lint + typecheck + tests + build
```

## Publishing the master repository

```bash
git remote add origin git@github.com:<you>/universal-web-template.git
git push -u origin main --tags
```

## Playwright (end-to-end tests, optional until Phase 10)

```bash
npx playwright install --with-deps chromium
npm run e2e
```

## End-to-end tests

Install browsers once with `npx playwright install`, then run `npm run e2e`. The config builds the app, serves it on port 4173 and runs the specs in `tests/e2e` on desktop and phone sizes.
