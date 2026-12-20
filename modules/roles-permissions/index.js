import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';
import { RolesProvider } from './hooks/RolesProvider.jsx';

/** Roles and permissions: adds can(permission) to the access context and a role administration screen. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  providers: [RolesProvider],
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'roles',
      access: 'protected',
      permission: 'roles.read',
      component: () => import('./pages/RolesPage.jsx'),
      title: 'Roles',
      nav: { label: 'Roles', icon: 'users', order: 50, group: 'Administration' },
    },
  ],
});

export { RolesProvider } from './hooks/RolesProvider.jsx';
export { UserRolesDialog } from './components/UserRolesDialog.jsx';
export { createRolesService } from './services/rolesService.js';
export {
  createPermissionChecker,
  permissionMatches,
  canAny,
  canAll,
  canOnResource,
} from './permissions/checker.js';
