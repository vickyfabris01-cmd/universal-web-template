// @ts-check
import { validateManifest } from './manifest.js';

/**
 * Checks that a module's code (its index.js definition) agrees with its module.json.
 * Every module's tests call this, so manifest and code cannot drift apart.
 *
 * @param {any} manifest  parsed module.json
 * @param {any} definition  the module's default export (from defineModule)
 * @param {{mounts?: Record<string, string>}} [options]  where `mount` ids are attached, as full paths
 * @returns {string[]} problems (empty when everything agrees)
 */
export function checkModuleContract(
  manifest,
  definition,
  { mounts = { app: '/app', settings: '/app/settings' } } = {},
) {
  const { valid, errors } = validateManifest(manifest);
  /** @type {string[]} */
  const problems = valid ? [] : errors.map((e) => `manifest: ${e}`);
  if (!valid) return problems;

  if (definition.name !== manifest.name)
    problems.push(`name: code says "${definition.name}", manifest says "${manifest.name}".`);
  if (definition.version !== manifest.version)
    problems.push(`version: code says ${definition.version}, manifest says ${manifest.version}.`);

  const sameList = (/** @type {string[]} */ a, /** @type {string[]} */ b) =>
    JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
  if (!sameList(definition.dependsOn ?? [], Object.keys(manifest.dependencies)))
    problems.push('dependsOn in index.js must match the dependencies in module.json.');
  if (
    !sameList(
      (definition.permissions ?? []).map((/** @type {any} */ p) => p.key),
      manifest.permissions.map((/** @type {any} */ p) => p.key),
    )
  )
    problems.push('permissions in index.js must match the permissions in module.json.');

  /** @type {string[]} */
  const actual = [];
  /** @param {any[]} routes @param {string} parent */
  const walk = (routes, parent) => {
    for (const route of routes ?? []) {
      let base = parent;
      if (route.mount) {
        if (!(route.mount in mounts))
          problems.push(`route "${route.path}" mounts under unknown id "${route.mount}".`);
        base = mounts[route.mount] ?? parent;
      }
      const full = route.index
        ? base
        : `${base.replace(/\/+$/, '')}/${route.path ?? ''}`
            .replace(/^\/\//, '/')
            .replace(/\/$/, '') || '/';
      const absolute =
        typeof route.path === 'string' && route.path.startsWith('/') && !route.mount
          ? route.path
          : full;
      if (!route.index && route.path !== undefined && route.path !== '*')
        actual.push(`${absolute}|${route.access ?? 'public'}|${route.permission ?? ''}`);
      walk(route.children, route.index ? base : absolute);
    }
  };
  walk(definition.routes, '');
  const expected = manifest.routes.map(
    (/** @type {any} */ r) => `${r.path}|${r.access}|${r.permission ?? ''}`,
  );
  if (!sameList(actual, expected))
    problems.push(
      `routes differ.\n  index.js: ${actual.sort().join(', ') || 'none'}\n  module.json: ${expected.sort().join(', ') || 'none'}`,
    );
  return problems;
}
