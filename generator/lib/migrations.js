// @ts-check
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseMigrationFile } from './manifest.js';

/**
 * @typedef {import('./registry.js').ModuleInfo} ModuleInfo
 * @typedef {{owner: string, file: string, number: number, sourcePath: string, sql: string}} Migration
 */

/**
 * Collects migrations in a safe order: core first, then each module in dependency order,
 * and by number within each owner. A module's tables therefore always exist before a dependent
 * module references them.
 *
 * @param {{coreMigrationsDir: string, coreFiles: string[], modules: ModuleInfo[]}} input  `modules` must already be in dependency order
 * @returns {Migration[]}
 */
export function collectMigrations({ coreMigrationsDir, coreFiles, modules }) {
  /** @type {Migration[]} */
  const list = [];
  for (const file of [...coreFiles].sort()) {
    const m = /^core_(\d{3})_/.exec(file);
    if (!m) throw new Error(`Core migration "${file}" must be named core_NNN_description.sql.`);
    const sourcePath = path.join(coreMigrationsDir, file);
    list.push({
      owner: 'core',
      file,
      number: Number(m[1]),
      sourcePath,
      sql: readFileSync(sourcePath, 'utf8'),
    });
  }
  for (const mod of modules) {
    const sorted = [...mod.manifest.database.migrations].sort();
    for (const file of sorted) {
      const parsed = parseMigrationFile(mod.name, file);
      if (!parsed) throw new Error(`Migration "${file}" does not belong to module ${mod.name}.`);
      const sourcePath = path.join(mod.dir, 'database', file);
      list.push({
        owner: mod.name,
        file,
        number: parsed.number,
        sourcePath,
        sql: readFileSync(sourcePath, 'utf8'),
      });
    }
  }
  return list;
}

/**
 * Supabase CLI expects "<timestamp>_name.sql". Timestamps are synthetic and strictly increasing,
 * so the order of this list is the order they run.
 * @param {Migration[]} migrations @param {Date} [base]
 * @returns {{fileName: string, sql: string}[]}
 */
export function toSupabaseFiles(migrations, base = new Date()) {
  const start = base.getTime();
  return migrations.map((m, i) => {
    const t = new Date(start + i * 1000).toISOString().replace(/[-:T]/g, '').slice(0, 14);
    return { fileName: `${t}_${m.file}`, sql: m.sql };
  });
}
