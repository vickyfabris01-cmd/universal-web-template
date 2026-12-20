import { Navigate, useLocation } from 'react-router-dom';
import { appConfig } from '../config/app.config.js';
import { useAccess } from './access.jsx';
import { Forbidden, Loading } from './fallbacks.jsx';

/**
 * Wraps a route element with access rules. This is a UX layer: real enforcement
 * happens in services and database row-level security.
 *
 * - access "protected": signed-in users only, others go to the login page (with a "from" location)
 * - access "guest": signed-out users only (login, register); signed-in users are sent onward
 * - permission: signed-in user must also hold this permission
 */
export function RouteGuard({ access = 'public', permission, children }) {
  const { status, isAuthenticated, can } = useAccess();
  const location = useLocation();

  if (access !== 'public' && status === 'loading') return <Loading />;

  if (access === 'protected' && !isAuthenticated) {
    return <Navigate to={appConfig.routing.loginPath} state={{ from: location }} replace />;
  }
  if (access === 'guest' && isAuthenticated) {
    const from = location.state?.from?.pathname;
    return <Navigate to={from ?? appConfig.routing.afterLoginPath} replace />;
  }
  if (permission && !can(permission)) {
    return isAuthenticated ? (
      <Forbidden />
    ) : (
      <Navigate to={appConfig.routing.loginPath} state={{ from: location }} replace />
    );
  }
  return children;
}
