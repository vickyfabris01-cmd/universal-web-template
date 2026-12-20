// @ts-check
/**
 * A chainable stand-in for the Supabase client, for unit tests. It records every call and resolves
 * with whatever you configure, so services can be tested without a database.
 *
 *   const { client, log } = createFakeSupabase({
 *     tables: { profiles: (ops) => ({ data: [...], count: 1, error: null }) },
 *     rpc: { set_user_status: { data: null, error: null } },
 *     auth: { signOut: async () => ({ error: null }) },
 *   });
 *
 * `log` has one entry per from() call ({ table, ops: [[method, ...args], ...] }) and one per rpc() call.
 *
 * @param {{tables?: Record<string, any>, rpc?: Record<string, any>, auth?: any, storage?: any}} [options]
 */
export function createFakeSupabase({ tables = {}, rpc = {}, auth = {}, storage } = {}) {
  /** @type {any[]} */
  const log = [];

  const resolveTable = (/** @type {string} */ table, /** @type {any[][]} */ ops) => {
    const t = tables[table];
    return typeof t === 'function' ? t(ops) : (t ?? { data: null, error: null });
  };

  const client = {
    from(/** @type {string} */ table) {
      /** @type {any[][]} */
      const ops = [];
      log.push({ table, ops });
      /** @type {any} */
      const proxy = new Proxy(
        {},
        {
          get(_target, prop) {
            if (prop === 'then')
              return (/** @type {any} */ resolve, /** @type {any} */ reject) =>
                Promise.resolve(resolveTable(table, ops)).then(resolve, reject);
            return (/** @type {any[]} */ ...args) => {
              ops.push([String(prop), ...args]);
              return proxy;
            };
          },
        },
      );
      return proxy;
    },
    rpc(/** @type {string} */ name, /** @type {any} */ args) {
      log.push({ rpc: name, args });
      const r = rpc[name];
      return Promise.resolve(
        typeof r === 'function' ? r(args) : (r ?? { data: null, error: null }),
      );
    },
    auth,
    storage,
  };
  return { client, log };
}

/** Finds the recorded operation list for the nth from(table) call. @param {any[]} log @param {string} table */
export const opsFor = (log, table, nth = 0) => log.filter((e) => e.table === table)[nth]?.ops ?? [];
