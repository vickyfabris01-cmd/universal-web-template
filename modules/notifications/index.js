import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** In-app notifications sent by staff; each user can read their own. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'notifications',
      access: 'protected',
      permission: 'notifications.manage',
      component: () => import('./pages/RecordsPage.jsx'),
      title: 'Notifications',
      nav: { label: 'Notifications', order: 20, group: 'Administration' },
    },
  ],
});
