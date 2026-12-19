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
  return {
    /** Register (or replace) the routes owned by `source`, for example "core" or "billing". */
    add(source, routes) {
      sources.set(source, routes);
      return this;
    },
    remove(source) {
      sources.delete(source);
    },
    /** @returns {RouteDef[]} */
    all() {
      return [...sources.values()].flat();
    },
    /**
     * Navigation items for an area ("app", "public"), sorted by nav.order.
     * @param {string} area
     */
    navigation(area) {
      return flattenRoutes(this.all())
        .filter((r) => r.nav && (r.nav.area ?? 'app') === area)
        .sort((a, b) => (a.nav?.order ?? 100) - (b.nav?.order ?? 100))
        .map((r) => ({
          ...r.nav,
          to: r.fullPath,
          access: r.access ?? 'public',
          permission: r.permission,
        }));
    },
  };
}
