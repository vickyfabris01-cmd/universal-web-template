import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Product catalogue with price in cents. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'products',
      access: 'protected',
      permission: 'products.manage',
      component: () => import('./pages/RecordsPage.jsx'),
      title: 'Products',
      nav: { label: 'Products', order: 30, group: 'Administration' },
    },
  ],
});
