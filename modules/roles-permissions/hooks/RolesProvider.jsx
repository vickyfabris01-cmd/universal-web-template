import { useEffect, useMemo, useState } from 'react';
import { logger } from '@core/logging';
import { AccessProvider, useAccess } from '@core/routing';
import { createPermissionChecker } from '../permissions/checker.js';
import { createRolesService } from '../services/rolesService.js';

const log = logger.child({ module: 'roles-permissions' });
const none = () => false;

/**
 * Loads the signed-in user's permissions and adds can(permission) to the access context.
 * Must sit inside the Authentication provider. While permissions load, status stays "loading",
 * so guarded routes wait instead of flashing "no access".
 */
export function RolesProvider({ children, service }) {
  const parent = useAccess();
  const roles = useMemo(() => service ?? createRolesService(), [service]);
  const userId = parent.user?.id ?? null;
  const [state, setState] = useState({ userId: null, permissions: [], ready: false });

  useEffect(() => {
    if (!parent.isAuthenticated || !userId) return undefined;
    let active = true;
    roles
      .getMyPermissions()
      .then((permissions) => active && setState({ userId, permissions, ready: true }))
      .catch((error) => {
        log.warn('could not load permissions', { message: error.message });
        if (active) setState({ userId, permissions: [], ready: true });
      });
    return () => {
      active = false;
    };
  }, [roles, parent.isAuthenticated, userId]);

  const loadedForUser = state.ready && state.userId === userId;
  const value = useMemo(() => {
    if (!parent.isAuthenticated) return { can: none };
    return {
      can: loadedForUser ? createPermissionChecker(state.permissions) : none,
      status: parent.status === 'loading' || !loadedForUser ? 'loading' : 'ready',
    };
  }, [parent.isAuthenticated, parent.status, loadedForUser, state.permissions]);

  return <AccessProvider value={value}>{children}</AccessProvider>;
}
