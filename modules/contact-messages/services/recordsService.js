// @ts-check
import { getSupabase, runQuery } from '@core/database';

export const TABLE = 'contact_messages';

/** @param {() => any} [client] */
export function createRecordsService(client = getSupabase) {
  const table = () => client().from(TABLE);
  return {
    list: () =>
      runQuery('contact_messages.list', () =>
        table().select('*').order('created_at', { ascending: false }),
      ),
    /** @param {Record<string, any>} values */
    create: (values) =>
      runQuery('contact_messages.create', () => table().insert(values).select().single()),
    /** @param {string} id @param {Record<string, any>} values */
    update: (id, values) =>
      runQuery('contact_messages.update', () =>
        table().update(values).eq('id', id).select().single(),
      ),
    /** @param {string} id */
    remove: (id) => runQuery('contact_messages.remove', () => table().delete().eq('id', id)),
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
