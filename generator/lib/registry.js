// @ts-check
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { validateManifest } from './manifest.js';

/**
 * @typedef {import('./manifest.js').ModuleManifest} ModuleManifest
 * @typedef {{name: string, dir: string, manifest: ModuleManifest}} ModuleInfo
 */

/**
 * Reads every module under `modulesDir`, validating each manifest and checking that its migration files exist.
 * @param {string} modulesDir
 * @returns {{modules: Map<string, ModuleInfo>, problems: string[]}}
 */
export function discoverModules(modulesDir) {
  /** @type {Map<string, ModuleInfo>} */
  const modules = new Map();
  /** @type {string[]} */
  const problems = [];
  if (!existsSync(modulesDir)) return { modules, problems };

  for (const entry of readdirSync(modulesDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const dir = path.join(modulesDir, entry.name);
    const file = path.join(dir, 'module.json');
    if (!existsSync(file)) {
      problems.push(`${entry.name}: missing module.json`);
      continue;
    }
    let manifest;
    try {
      manifest = JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      problems.push(
        `${entry.name}: module.json is not valid JSON (${/** @type {Error} */ (e).message})`,
      );
      continue;
    }
    const { valid, errors } = validateManifest(manifest);
    if (!valid) {
      problems.push(...errors.map((e) => `${entry.name}: ${e}`));
      continue;
    }
    if (manifest.name !== entry.name)
      problems.push(`${entry.name}: manifest name "${manifest.name}" must match the folder name.`);
    for (const migration of manifest.database.migrations) {
      if (!existsSync(path.join(dir, 'database', migration)))
        problems.push(`${entry.name}: migration database/${migration} is listed but missing.`);
    }
    if (!existsSync(path.join(dir, 'index.js')))
      problems.push(`${entry.name}: missing index.js (the module entry point).`);
    modules.set(manifest.name, { name: manifest.name, dir, manifest });
  }
  return { modules, problems };
}
