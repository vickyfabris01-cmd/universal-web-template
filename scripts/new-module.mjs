#!/usr/bin/env node
// Usage: npm run new:module -- <name> [--depends authentication,roles-permissions] [--description "..."]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scaffoldModule } from '../generator/lib/scaffold.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [name, ...rest] = process.argv.slice(2);
if (!name || name.startsWith('--')) {
  console.error('Usage: npm run new:module -- <name> [--depends a,b] [--description "text"]');
  process.exit(1);
}
const flag = (key) => {
  const i = rest.indexOf(`--${key}`);
  return i === -1 ? undefined : rest[i + 1];
};
const dependencies = Object.fromEntries(
  (flag('depends') ?? '')
    .split(',')
    .filter(Boolean)
    .map((d) => [d, '>=0.1.0 <1.0.0']),
);

try {
  const dir = scaffoldModule({
    modulesDir: path.join(root, 'modules'),
    name,
    dependencies,
    description: flag('description'),
  });
  console.log(`Created ${path.relative(root, dir)}`);
  console.log('Next: fill in module.json, add routes/permissions in index.js, then run npm test.');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
