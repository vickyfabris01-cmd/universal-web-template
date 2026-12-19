// @ts-check
import { satisfies } from './semver.js';

/**
 * @typedef {import('./registry.js').ModuleInfo} ModuleInfo
 * @typedef {object} Resolution
 * @property {string[]} order                      Module names, dependencies first
 * @property {{name: string, requiredBy: string}[]} added  Modules pulled in as dependencies
 * @property {string[]} errors                     Problems that make the combination invalid
 */

export class ResolutionError extends Error {
  /** @param {string[]} errors */
  constructor(errors) {
    super(`Cannot resolve modules:\n- ${errors.join('\n- ')}`);
    this.name = 'ResolutionError';
    this.errors = errors;
  }
}

/**
 * Works out which modules a project needs and in what order.
 * Adds missing dependencies (reporting them), rejects unknown modules, incompatible versions,
 * modules that do not support this core version, and cycles.
 *
 * @param {string[]} selected
 * @param {Map<string, ModuleInfo>} available
 * @param {{coreVersion: string}} options
 * @returns {Resolution}
 */
export function resolveModules(selected, available, { coreVersion }) {
  /** @type {string[]} */
  const errors = [];
  /** @type {{name: string, requiredBy: string}[]} */
  const added = [];
  const wanted = new Set(selected);

  for (const name of selected)
    if (!available.has(name))
      errors.push(
        `Unknown module "${name}". Available: ${[...available.keys()].sort().join(', ') || 'none'}.`,
      );

  // Pull in transitive dependencies.
  const queue = selected.filter((n) => available.has(n));
  const seen = new Set(queue);
  while (queue.length) {
    const name = /** @type {string} */ (queue.shift());
    for (const dep of Object.keys(
      /** @type {ModuleInfo} */ (available.get(name)).manifest.dependencies,
    )) {
      if (!available.has(dep)) {
        errors.push(`Module "${name}" needs "${dep}", which does not exist.`);
        continue;
      }
      if (!wanted.has(dep) && !seen.has(dep)) added.push({ name: dep, requiredBy: name });
      if (!seen.has(dep)) {
        seen.add(dep);
        queue.push(dep);
      }
    }
  }

  // Version checks.
  for (const name of seen) {
    const { manifest } = /** @type {ModuleInfo} */ (available.get(name));
    if (!satisfies(coreVersion, manifest.core))
      errors.push(
        `Module "${name}" ${manifest.version} supports core ${manifest.core}, but this is core ${coreVersion}.`,
      );
    for (const [dep, range] of Object.entries(manifest.dependencies)) {
      const depInfo = available.get(dep);
      if (depInfo && !satisfies(depInfo.manifest.version, range))
        errors.push(
          `Module "${name}" needs ${dep} ${range}, but ${dep} is ${depInfo.manifest.version}.`,
        );
    }
  }

  // Topological order (dependencies first); alphabetical among equals so output is stable.
  /** @type {string[]} */
  const order = [];
  const state = new Map();
  /** @param {string} name @param {string[]} trail */
  const visit = (name, trail) => {
    if (state.get(name) === 'done') return;
    if (state.get(name) === 'visiting') {
      errors.push(`Circular dependency: ${[...trail, name].join(' -> ')}`);
      return;
    }
    state.set(name, 'visiting');
    const deps = Object.keys(/** @type {ModuleInfo} */ (available.get(name)).manifest.dependencies)
      .filter((d) => available.has(d))
      .sort();
    for (const dep of deps) visit(dep, [...trail, name]);
    state.set(name, 'done');
    order.push(name);
  };
  [...seen].sort().forEach((n) => visit(n, []));

  return { order, added, errors };
}

/** Like resolveModules but throws a ResolutionError when anything is wrong. */
export function resolveOrThrow(selected, available, options) {
  const result = resolveModules(selected, available, options);
  if (result.errors.length) throw new ResolutionError(result.errors);
  return result;
}
