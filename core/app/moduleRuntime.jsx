import { ConfigError } from '../services/errors.js';

/**
 * Module runtime: how modules plug into the core.
 * @typedef {import('../types/index.js').ModuleDefinition} ModuleDefinition
 */

/**
 * Validates and freezes a module definition. Every module's index.js default-exports one.
 * @param {ModuleDefinition} def @returns {Readonly<Required<ModuleDefinition>>}
 */
export function defineModule(def) {
  if (!def || typeof def.name !== 'string' || !/^[a-z][a-z0-9-]*$/.test(def.name)) {
    throw new ConfigError('defineModule: "name" must be a kebab-case string.');
  }
  if (typeof def.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(def.version)) {
    throw new ConfigError(`defineModule(${def.name}): "version" must look like 1.2.3.`);
  }
  const permissions = def.permissions ?? [];
  const keys = new Set();
  for (const p of permissions) {
    if (!p.key || keys.has(p.key))
      throw new ConfigError(`defineModule(${def.name}): duplicate or empty permission "${p.key}".`);
    keys.add(p.key);
  }
  return Object.freeze({
    name: def.name,
    version: def.version,
    dependsOn: def.dependsOn ?? [],
    routes: def.routes ?? [],
    permissions,
    providers: def.providers ?? [],
    slots: def.slots ?? {},
  });
}

/**
 * Orders modules so every module comes after the modules it depends on.
 * Throws ConfigError for a missing dependency or a cycle.
 * @param {ModuleDefinition[]} modules @returns {ModuleDefinition[]}
 */
export function sortModules(modules) {
  const byName = new Map(modules.map((m) => [m.name, m]));
  /** @type {ModuleDefinition[]} */
  const sorted = [];
  const state = new Map();
  /** @param {ModuleDefinition} mod @param {string[]} trail */
  const visit = (mod, trail) => {
    if (state.get(mod.name) === 'done') return;
    if (state.get(mod.name) === 'visiting')
      throw new ConfigError(`Circular module dependency: ${[...trail, mod.name].join(' -> ')}`);
    state.set(mod.name, 'visiting');
    for (const dep of mod.dependsOn ?? []) {
      const found = byName.get(dep);
      if (!found)
        throw new ConfigError(
          `Module "${mod.name}" needs module "${dep}", which is not installed.`,
        );
      visit(found, [...trail, mod.name]);
    }
    state.set(mod.name, 'done');
    sorted.push(mod);
  };
  [...modules].sort((a, b) => a.name.localeCompare(b.name)).forEach((m) => visit(m, []));
  return sorted;
}

/** Collects the permissions every installed module declares, for the Roles module and admin screens. */
export function createPermissionRegistry() {
  /** @type {Map<string, {key: string, description: string}[]>} */
  const sources = new Map();
  return {
    add(source, permissions) {
      sources.set(source, permissions);
    },
    clear() {
      sources.clear();
    },
    /** @returns {{key: string, description: string, module: string}[]} */
    all() {
      return [...sources.entries()].flatMap(([module, list]) =>
        list.map((p) => ({ ...p, module })),
      );
    },
    /** @returns {Record<string, {key: string, description: string, module: string}[]>} */
    grouped() {
      /** @type {Record<string, any[]>} */
      const out = {};
      for (const p of this.all()) (out[p.module] ??= []).push(p);
      return out;
    },
    has: (key) => [...sources.values()].some((list) => list.some((p) => p.key === key)),
  };
}

export const permissionRegistry = createPermissionRegistry();

/**
 * Extension points the core exposes (for example "headerActions"). Modules fill them through
 * their definition's `slots`; the core renders them with <Slot name="..." />.
 */
export function createSlotRegistry() {
  /** @type {Map<string, Record<string, any[]>>} */
  const sources = new Map();
  return {
    add(source, slots) {
      sources.set(source, slots);
    },
    clear() {
      sources.clear();
    },
    /** @param {string} name */
    get: (name) => [...sources.values()].flatMap((slots) => slots[name] ?? []),
  };
}

export const slotRegistry = createSlotRegistry();

/** Renders every component registered for a slot, in module order. */
export function Slot({ name, registry = slotRegistry }) {
  return registry.get(name).map((Component, i) => <Component key={i} />);
}

/**
 * Registers every module's routes and permissions. Returns the modules in initialisation order.
 * @param {ModuleDefinition[]} modules
 * @param {{routeRegistry: ReturnType<typeof import('../routing/registry.js').createRouteRegistry>, permissions?: ReturnType<typeof createPermissionRegistry>}} targets
 */
export function registerModules(
  modules,
  { routeRegistry, permissions = permissionRegistry, slots = slotRegistry },
) {
  const ordered = sortModules(modules);
  const seen = new Map();
  for (const mod of ordered) {
    for (const p of mod.permissions ?? []) {
      if (seen.has(p.key))
        throw new ConfigError(
          `Permission "${p.key}" is declared by both "${seen.get(p.key)}" and "${mod.name}".`,
        );
      seen.set(p.key, mod.name);
    }
    routeRegistry.add(mod.name, mod.routes ?? []);
    permissions.add(mod.name, mod.permissions ?? []);
    slots.add(mod.name, mod.slots ?? {});
  }
  return ordered;
}

/** Wraps children in every module's providers, outermost first, in dependency order. */
export function ModuleProviders({ modules, children }) {
  const providers = modules.flatMap((m) => m.providers ?? []);
  return providers.reduceRight((tree, Provider) => <Provider>{tree}</Provider>, children);
}

/** True if a module with this name is installed. @param {ModuleDefinition[]} modules @param {string} name */
export const hasModule = (modules, name) => modules.some((m) => m.name === name);
