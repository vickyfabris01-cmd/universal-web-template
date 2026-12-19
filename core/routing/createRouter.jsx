import { Suspense, lazy, useMemo } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { RouteGuard } from './guards.jsx';
import { Loading } from './fallbacks.jsx';

/** Renders a lazily loaded page component. */
function LazyRoute({ loader }) {
  const Component = useMemo(() => lazy(loader), [loader]);
  return (
    <Suspense fallback={<Loading />}>
      <Component />
    </Suspense>
  );
}

/**
 * Converts route definitions into React Router route objects.
 * @param {import('../types/index.js').RouteDef} def
 * @param {{errorElement?: any}} options
 */
export function toRouteObject(def, options = {}) {
  const { access = 'public', permission, component, element, children, nav, title } = def;

  let el = element ?? (component ? <LazyRoute loader={component} /> : undefined);
  if (el && (access !== 'public' || permission)) {
    el = (
      <RouteGuard access={access} permission={permission}>
        {el}
      </RouteGuard>
    );
  }

  const route = { handle: { title, nav, access, permission } };
  if (def.index) route.index = true;
  else if (def.path !== undefined) route.path = def.path;
  if (el) route.element = el;
  if (options.errorElement && !def.index) route.errorElement = options.errorElement;
  if (children?.length && !def.index) route.children = children.map((c) => toRouteObject(c));
  return route;
}

/**
 * @param {import('../types/index.js').RouteDef[]} routes
 * @param {{errorElement?: any, createRouter?: typeof createBrowserRouter}} [options]
 */
export function createAppRouter(routes, { errorElement, createRouter = createBrowserRouter } = {}) {
  return createRouter(routes.map((r) => toRouteObject(r, { errorElement })));
}
