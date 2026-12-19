/**
 * Every module present in /modules, discovered at build time. A generated project contains
 * only the modules it selected, so this list is the project's installed set.
 */
const found = import.meta.glob('../../modules/*/index.js', { eager: true });

/** @type {import('../types/index.js').ModuleDefinition[]} */
export const installedModules = Object.values(found).map((m) => /** @type {any} */ (m).default);
