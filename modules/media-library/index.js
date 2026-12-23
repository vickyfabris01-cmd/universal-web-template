import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';

/** Catalogue of media files by name, address and kind. Uploading through the storage adapter is not included. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'media-library',
      access: 'protected',
      permission: 'media.manage',
      component: () => import('./pages/RecordsPage.jsx'),
      title: 'Media',
      nav: { label: 'Media', order: 65, group: 'Administration' },
    },
  ],
});
