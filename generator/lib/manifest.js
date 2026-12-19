// @ts-check
import { isValidRange, parseVersion } from './semver.js';

/**
 * Module manifest (module.json) contract.
 *
 * @typedef {object} ModuleManifest
 * @property {string} name                       kebab-case, unique, matches the folder name
 * @property {string} version                    MAJOR.MINOR.PATCH
 * @property {string} description
 * @property {string} core                       compatible core range, for example ">=0.1.0 <1.0.0"
 * @property {Record<string, string>} dependencies   other modules this one needs, with version ranges
 * @property {Record<string, string>} packages       npm packages this module adds to a project
 * @property {('payments'|'email'|'storage')[]} adapters  adapters the module expects the project to configure
 * @property {{migrations: string[]}} database       numbered SQL files in database/, in order
 * @property {{key: string, required: boolean, description: string}[]} env
 * @property {{path: string, access: 'public'|'protected'|'guest', permission?: string}[]} routes
 * @property {{key: string, description: string}[]} permissions
 * @property {string[]} provides                 capability names other modules may rely on
 * @property {string[]} setup                    human setup steps shown after generation
 */

export const ADAPTER_NAMES = ['payments', 'email', 'storage'];
export const NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
export const PERMISSION_PATTERN = /^[a-z][a-z0-9-]*\.[a-z0-9_*-]+$/;

/** user-management -> user_management */
export const migrationPrefix = (/** @type {string} */ name) => name.replace(/-/g, '_');

/** @param {string} name @param {string} file */
export function parseMigrationFile(name, file) {
  const m = new RegExp(`^${migrationPrefix(name)}_(\\d{3})_([a-z0-9_]+)\\.sql$`).exec(file);
  return m ? { number: Number(m[1]), label: m[2] } : null;
}

const isObject = (/** @type {any} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Validates a parsed module.json. Returns every problem found, not just the first.
 * @param {any} manifest @returns {{valid: boolean, errors: string[]}}
 */
export function validateManifest(manifest) {
  /** @type {string[]} */
  const errors = [];
  const err = (/** @type {string} */ m) => errors.push(m);

  if (!isObject(manifest)) return { valid: false, errors: ['Manifest must be a JSON object.'] };
  const {
    name,
    version,
    description,
    core,
    dependencies,
    packages,
    adapters,
    database,
    env,
    routes,
    permissions,
    provides,
    setup,
  } = manifest;

  if (typeof name !== 'string' || !NAME_PATTERN.test(name))
    err('name must be kebab-case, for example "user-management".');
  if (typeof version !== 'string' || !parseVersion(version)) err('version must look like 1.2.3.');
  if (typeof description !== 'string' || description.trim() === '') err('description is required.');
  if (typeof core !== 'string' || !isValidRange(core))
    err('core must be a valid version range, for example ">=0.1.0 <1.0.0".');

  if (!isObject(dependencies)) err('dependencies must be an object (use {} for none).');
  else {
    for (const [dep, range] of Object.entries(dependencies)) {
      if (!NAME_PATTERN.test(dep)) err(`dependency "${dep}" is not a valid module name.`);
      if (dep === name) err('a module cannot depend on itself.');
      if (typeof range !== 'string' || !isValidRange(range))
        err(`dependency "${dep}" needs a valid version range.`);
    }
  }
  if (!isObject(packages)) err('packages must be an object (use {} for none).');
  else
    for (const [pkg, range] of Object.entries(packages))
      if (typeof range !== 'string' || range === '') err(`package "${pkg}" needs a version.`);

  if (!Array.isArray(adapters) || adapters.some((a) => !ADAPTER_NAMES.includes(a)))
    err(`adapters must be a list drawn from: ${ADAPTER_NAMES.join(', ')}.`);

  if (!isObject(database) || !Array.isArray(database.migrations))
    err('database.migrations must be a list (use [] for none).');
  else {
    let last = 0;
    for (const file of database.migrations) {
      const parsed = typeof name === 'string' ? parseMigrationFile(name, file) : null;
      if (!parsed)
        err(
          `migration "${file}" must be named ${typeof name === 'string' ? migrationPrefix(name) : 'module'}_NNN_description.sql.`,
        );
      else if (parsed.number !== last + 1)
        err(
          `migration "${file}" is out of sequence (expected number ${String(last + 1).padStart(3, '0')}).`,
        );
      else last = parsed.number;
    }
  }

  if (!Array.isArray(env)) err('env must be a list.');
  else
    for (const e of env)
      if (
        !isObject(e) ||
        typeof e.key !== 'string' ||
        typeof e.required !== 'boolean' ||
        typeof e.description !== 'string'
      )
        err('each env entry needs key, required (boolean) and description.');

  if (!Array.isArray(routes)) err('routes must be a list.');
  else
    for (const r of routes)
      if (
        !isObject(r) ||
        typeof r.path !== 'string' ||
        !['public', 'protected', 'guest'].includes(r.access)
      )
        err('each route needs a path and access (public, protected or guest).');

  if (!Array.isArray(permissions)) err('permissions must be a list.');
  else {
    const seen = new Set();
    for (const p of permissions) {
      if (
        !isObject(p) ||
        typeof p.key !== 'string' ||
        !PERMISSION_PATTERN.test(p.key) ||
        typeof p.description !== 'string'
      )
        err('each permission needs a key like "users.read" and a description.');
      else if (seen.has(p.key)) err(`duplicate permission "${p.key}".`);
      else seen.add(p.key);
    }
  }
  if (!Array.isArray(provides) || provides.some((p) => typeof p !== 'string'))
    err('provides must be a list of strings.');
  if (!Array.isArray(setup) || setup.some((s) => typeof s !== 'string'))
    err('setup must be a list of strings.');

  return { valid: errors.length === 0, errors };
}
