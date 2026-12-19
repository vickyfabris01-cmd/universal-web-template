// @ts-check
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NAME_PATTERN, migrationPrefix } from './manifest.js';

const TEMPLATE_DIR = path.join(
  path.dirname(new URL(import.meta.url).pathname),
  '..',
  'templates',
  'module',
);

/** "user-management" -> "User management" */
const titleCase = (/** @type {string} */ name) =>
  name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
/** "user-management" -> "userManagement" */
const camelCase = (/** @type {string} */ name) => name.replace(/-(\w)/g, (_, c) => c.toUpperCase());

/**
 * Creates modules/<name>/ from the template with a valid manifest, entry point and a starter test.
 * @param {{modulesDir: string, name: string, dependencies?: Record<string, string>, description?: string}} options
 * @returns {string} the new module directory
 */
export function scaffoldModule({ modulesDir, name, dependencies = {}, description }) {
  if (!NAME_PATTERN.test(name))
    throw new Error(`"${name}" is not a valid module name. Use kebab-case, for example "booking".`);
  const dir = path.join(modulesDir, name);
  if (existsSync(dir)) throw new Error(`Module "${name}" already exists at ${dir}.`);

  const tokens = {
    __NAME__: name,
    __TITLE__: titleCase(name),
    __CAMEL__: camelCase(name),
    __PREFIX__: migrationPrefix(name),
    __DESCRIPTION__: description ?? `${titleCase(name)} module.`,
    __DEPENDENCIES__: JSON.stringify(dependencies),
    __DEPENDS_ON__: JSON.stringify(Object.keys(dependencies)),
  };
  /** @param {string} text */
  const fill = (text) => Object.entries(tokens).reduce((acc, [k, v]) => acc.split(k).join(v), text);

  /** @param {string} from @param {string} to */
  const copyDir = (from, to) => {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from)) {
      const src = path.join(from, entry);
      const dest = path.join(to, fill(entry).replace(/\.tpl$/, ''));
      if (statSync(src).isDirectory()) copyDir(src, dest);
      else writeFileSync(dest, fill(readFileSync(src, 'utf8')));
    }
  };
  copyDir(TEMPLATE_DIR, dir);
  return dir;
}
