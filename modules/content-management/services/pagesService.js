// @ts-check
import { getSupabase, runQuery } from '@core/database';

/** @param {string} title */
export const slugify = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** @param {() => any} [client] */
export function createPagesService(client = getSupabase) {
  const table = () => client().from('content_pages');
  return {
    list: () =>
      runQuery('content.list', () => table().select('*').order('updated_at', { ascending: false })),
    /** @param {string} title */
    create: (title) =>
      runQuery('content.create', () =>
        table()
          .insert({ title: title.trim(), slug: slugify(title) })
          .select()
          .single(),
      ),
    /** @param {string} id @param {Record<string, any>} values */
    update: (id, values) =>
      runQuery('content.update', () => table().update(values).eq('id', id).select().single()),
  };
}
