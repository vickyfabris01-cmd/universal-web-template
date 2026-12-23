// @ts-check
import { readFileSync } from 'node:fs';

/** @param {string} file */
export function loadPresets(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

/**
 * Turns a preset name and an explicit module list into one list of module names.
 * "*" in a preset means every available module.
 * @param {{ preset?: string, modules?: string[] }} choice
 * @param {Record<string, { modules: string[] }>} presets
 * @param {string[]} available
 */
export function expandSelection({ preset, modules = [] }, presets, available) {
  let fromPreset = [];
  if (preset) {
    const found = presets[preset];
    if (!found) {
      throw new Error(
        `Unknown preset "${preset}". Choose one of: ${Object.keys(presets).join(', ')}.`,
      );
    }
    fromPreset = found.modules.includes('*') ? [...available] : found.modules;
  }
  return [...new Set([...fromPreset, ...modules])];
}
