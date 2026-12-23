import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Manually recorded payments (cash, M-Pesa, card). Live provider integration is not included. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'payments',
      access: 'protected',
      permission: 'payments.manage',
      component: () => import('./pages/RecordsPage.jsx'),
      title: 'Payments',
      nav: { label: 'Payments', order: 40, group: 'Administration' },
    },
  ],
});
