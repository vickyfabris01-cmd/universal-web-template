// @ts-check
/**
 * Route registry: the core and every module register their routes here, so navigation
 * menus and the router are built from one source.
 * @typedef {import('../types/index.js').RouteDef} RouteDef
 */

/**
 * @param {string} parent @param {string} [path]
 */
export function joinPaths(parent, path = '') {
  if (path.startsWith('/')) return path;
  const joined = `${parent.replace(/\/+$/, '')}/${path}`.replace(/\/+$/, '');
  return joined === '' ? '/' : joined;
}

/**
 * Flattens nested routes into entries that carry their full path.
 * @param {RouteDef[]} routes @param {string} [parentPath]
 * @returns {(RouteDef & {fullPath: string})[]}
 */
export function flattenRoutes(routes, parentPath = '') {
  return routes.flatMap((route) => {
    const fullPath = route.index ? parentPath || '/' : joinPaths(parentPath || '/', route.path);
    return [{ ...route, fullPath }, ...flattenRoutes(route.children ?? [], fullPath)];
  });
}

export function createRouteRegistry() {
  /** @type {Map<string, RouteDef[]>} */
  const sources = new Map();

  /** Splits routes into top-level routes and routes that mount under another route's id. */
  function split() {
    /** @type {RouteDef[]} */
    const top = [];
    /** @type {Map<string, RouteDef[]>} */
    const mounted = new Map();
    for (const routes of sources.values()) {
      for (const route of routes) {
        if (route.mount) mounted.set(route.mount, [...(mounted.get(route.mount) ?? []), route]);
        else top.push(route);
      }
    }
    return { top, mounted };
  }

  return {
    /** Register (or replace) the routes owned by `source`, for example "core" or "billing". */
    add(source, routes) {
      sources.set(source, routes);
      return this;
    },
    remove(source) {
      sources.delete(source);
    },
    /**
     * All routes as one tree. A route with `mount: 'app'` becomes a child of the route with `id: 'app'`.
     * @returns {RouteDef[]}
     */
    all() {
      const { top, mounted } = split();
      /** @param {RouteDef} route @returns {RouteDef} */
      const attach = (route) => {
        const extra = (route.id && mounted.get(route.id)) || [];
        if (!route.children && extra.length === 0) return route;
        return { ...route, children: [...(route.children ?? []), ...extra].map(attach) };
      };
      return top.map(attach);
    },
    /** Mounted routes whose target id does not exist (a module installed without its host). */
    orphans() {
      const { mounted } = split();
      const ids = new Set(
        flattenRoutes(this.all())
          .map((r) => r.id)
          .filter(Boolean),
      );
      return [...mounted.entries()].filter(([id]) => !ids.has(id)).flatMap(([, routes]) => routes);
    },
    /**
     * Navigation items for an area ("app", "public", "settings"), sorted by nav.order.
     * @param {string} area
     */
    navigation(area) {
      return flattenRoutes(this.all())
        .filter((r) => r.nav && (r.nav.area ?? 'app') === area)
        .sort((a, b) => (a.nav?.order ?? 100) - (b.nav?.order ?? 100))
        .map((r) => ({
          ...r.nav,
          to: r.fullPath,
          end: r.nav?.end ?? Boolean(r.index),
          access: r.access ?? 'public',
          permission: r.permission,
        }));
    },
  };
}
