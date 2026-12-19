// @ts-check
import { getSupabase } from './supabase.js';
import { runQuery } from './query.js';

/**
 * Standard CRUD service for one table. Module services build on this and add their own rules.
 * Row-level security remains the real access boundary.
 *
 * @param {string} table
 * @param {{getClient?: () => any, idColumn?: string, select?: string}} [options]
 */
export function createTableService(table, options = {}) {
  const { getClient = getSupabase, idColumn = 'id', select = '*' } = options;

  return {
    /**
     * @param {{filters?: Record<string, any>, orderBy?: string, ascending?: boolean, page?: number, pageSize?: number}} [params]
     * @returns {Promise<{rows: any[], total: number}>}
     */
    list({ filters = {}, orderBy, ascending = true, page = 1, pageSize = 20 } = {}) {
      return runQuery(`${table}.list`, async () => {
        let query = getClient().from(table).select(select, { count: 'exact' });
        for (const [column, value] of Object.entries(filters)) {
          if (Array.isArray(value)) query = query.in(column, value);
          else if (value === null) query = query.is(column, null);
          else query = query.eq(column, value);
        }
        if (orderBy) query = query.order(orderBy, { ascending });
        const from = (page - 1) * pageSize;
        const res = await query.range(from, from + pageSize - 1);
        return { data: { rows: res.data ?? [], total: res.count ?? 0 }, error: res.error };
      });
    },
    /** @param {string|number} id */
    getById(id) {
      return runQuery(`${table}.getById`, () =>
        getClient().from(table).select(select).eq(idColumn, id).single(),
      );
    },
    /** @param {Record<string, any>} values */
    create(values) {
      return runQuery(`${table}.create`, () =>
        getClient().from(table).insert(values).select(select).single(),
      );
    },
    /** @param {string|number} id @param {Record<string, any>} values */
    update(id, values) {
      return runQuery(`${table}.update`, () =>
        getClient().from(table).update(values).eq(idColumn, id).select(select).single(),
      );
    },
    /** @param {string|number} id */
    remove(id) {
      return runQuery(`${table}.remove`, () => getClient().from(table).delete().eq(idColumn, id));
    },
  };
}
