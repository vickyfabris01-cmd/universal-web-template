import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Audit log: a read-only history of role changes. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'audit',
      access: 'protected',
      permission: 'audit.read',
      component: () => import('./pages/AuditPage.jsx'),
      title: 'Audit log',
      nav: { label: 'Audit log', order: 70, group: 'Administration' },
    },
  ],
});
