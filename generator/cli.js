#!/usr/bin/env node
// @ts-check
// Prototype generator. Usage:
//   npm run generate -- --name "Riverside School" --modules user-management --dest ../generated-projects/Riverside [--yes]
//   npm run generate -- --list
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { assembleProject } from './lib/assemble.js';
import { discoverModules } from './lib/registry.js';
import { resolveModules } from './lib/resolve.js';

const masterRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** @param {string[]} argv */
export function parseArgs(argv) {
  /** @type {Record<string, string|boolean>} */
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { modules: available, problems } = discoverModules(path.join(masterRoot, 'modules'));
  if (problems.length) {
    console.error(`Module problems:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }

  if (args.list) {
    for (const m of [...available.values()].sort((a, b) => a.name.localeCompare(b.name))) {
      const deps = Object.keys(m.manifest.dependencies);
      console.log(
        `${m.name} ${m.manifest.version}${deps.length ? `  (needs ${deps.join(', ')})` : ''}\n    ${m.manifest.description}`,
      );
    }
    return;
  }

  if (typeof args.name !== 'string' || typeof args.dest !== 'string') {
    console.error(
      'Usage: npm run generate -- --name "Project name" --dest <folder> [--modules a,b] [--description "..."] [--color #1F6F5C] [--no-git] [--yes]\n       npm run generate -- --list',
    );
    process.exit(1);
  }

  const selected =
    typeof args.modules === 'string'
      ? args.modules
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
  const core = JSON.parse(readFileSync(path.join(masterRoot, 'core', 'core.json'), 'utf8'));
  const resolution = resolveModules(selected, available, { coreVersion: core.version });
  if (resolution.errors.length) {
    console.error(`Cannot build this combination:\n- ${resolution.errors.join('\n- ')}`);
    process.exit(1);
  }

  if (resolution.added.length) {
    console.log('These modules are needed by the ones you picked:');
    for (const a of resolution.added) console.log(`  + ${a.name} (required by ${a.requiredBy})`);
    if (!args.yes) {
      if (!process.stdin.isTTY) {
        console.error('Re-run with --yes to include them.');
        process.exit(1);
      }
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      const answer = (await rl.question('Include them? [Y/n] ')).trim().toLowerCase();
      rl.close();
      if (answer === 'n' || answer === 'no') {
        console.error('Cancelled.');
        process.exit(1);
      }
    }
  }

  const result = assembleProject({
    masterRoot,
    dest: path.resolve(args.dest),
    name: args.name,
    modules: selected,
    description: typeof args.description === 'string' ? args.description : undefined,
    primaryColor: typeof args.color === 'string' ? args.color : undefined,
    git: !args['no-git'],
  });

  console.log(`\nCreated ${result.dest}`);
  console.log(
    `Modules: ${result.record.modules.map((m) => `${m.name}@${m.version}`).join(', ') || 'none'}`,
  );
  console.log(`Migrations: ${result.record.migrations.length} (in supabase/migrations)`);
  console.log(`Git: ${result.gitInitialised ? 'initialised with one commit' : 'not initialised'}`);
  console.log(`\nNext:\n  cd ${args.dest}\n  bash scripts/setup.sh\n  npm run dev`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
