import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Content management: draft and publish pages. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      path: '/p/:slug',
      access: 'public',
      component: () => import('./pages/PublicPage.jsx'),
      title: 'Page',
    },
    {
      mount: 'app',
      path: 'content',
      access: 'protected',
      permission: 'content.manage',
      component: () => import('./pages/ContentPage.jsx'),
      title: 'Content',
      nav: { label: 'Content', order: 60, group: 'Administration' },
    },
  ],
});

export { createPagesService, slugify } from './services/pagesService.js';
