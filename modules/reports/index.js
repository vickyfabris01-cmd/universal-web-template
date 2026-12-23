import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Reports: a summary of orders, revenue and products. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'reports',
      access: 'protected',
      permission: 'reports.read',
      component: () => import('./pages/ReportsPage.jsx'),
      title: 'Reports',
      nav: { label: 'Reports', order: 15, group: 'Administration' },
    },
  ],
});
