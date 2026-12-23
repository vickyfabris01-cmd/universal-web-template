import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Customer orders with a status. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'orders',
      access: 'protected',
      permission: 'orders.manage',
      component: () => import('./pages/RecordsPage.jsx'),
      title: 'Orders',
      nav: { label: 'Orders', order: 35, group: 'Administration' },
    },
  ],
});
