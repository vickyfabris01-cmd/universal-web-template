import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Data export: download a table as CSV. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'data-export',
      access: 'protected',
      permission: 'export.run',
      component: () => import('./pages/ExportPage.jsx'),
      title: 'Export data',
      nav: { label: 'Export data', order: 75, group: 'Administration' },
    },
  ],
});
