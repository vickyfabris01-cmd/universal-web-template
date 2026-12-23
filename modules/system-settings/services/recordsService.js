// @ts-check
import { getSupabase, runQuery } from '@core/database';

export const TABLE = 'app_settings';

/** @param {() => any} [client] */
export function createRecordsService(client = getSupabase) {
  const table = () => client().from(TABLE);
  return {
    list: () =>
      runQuery('app_settings.list', () =>
        table().select('*').order('created_at', { ascending: false }),
      ),
    /** @param {Record<string, any>} values */
    create: (values) =>
      runQuery('app_settings.create', () => table().insert(values).select().single()),
    /** @param {string} id @param {Record<string, any>} values */
    update: (id, values) =>
      runQuery('app_settings.update', () => table().update(values).eq('id', id).select().single()),
    /** @param {string} id */
    remove: (id) => runQuery('app_settings.remove', () => table().delete().eq('id', id)),
  };
}

/** Turns form text into values the table accepts. */
export function normalise(fields, form) {
  const out = {};
  for (const [name, type] of fields) {
    const v = form[name];
    out[name] =
      type === 'int'
        ? Math.max(0, Math.trunc(Number(v) || 0))
        : type === 'bool'
          ? Boolean(v)
          : (v ?? '');
  }
  return out;
}
