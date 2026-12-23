import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Messages sent from the public form at /contact, read by staff. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      path: '/contact',
      access: 'public',
      component: () => import('./pages/ContactPage.jsx'),
      title: 'Contact',
    },
    {
      mount: 'app',
      path: 'contact-messages',
      access: 'protected',
      permission: 'contact.manage',
      component: () => import('./pages/RecordsPage.jsx'),
      title: 'Contact inbox',
      nav: { label: 'Contact inbox', order: 25, group: 'Administration' },
    },
  ],
});
