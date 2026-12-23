import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Key-value application settings edited by administrators. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'system-settings',
      access: 'protected',
      permission: 'settings.manage',
      component: () => import('./pages/RecordsPage.jsx'),
      title: 'System settings',
      nav: { label: 'System settings', order: 80, group: 'Administration' },
    },
  ],
});
