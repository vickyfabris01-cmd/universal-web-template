import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';
import { ProfileProvider } from './hooks/ProfileProvider.jsx';

/** User management: profiles for everyone, an administrator user list, and account suspension. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  providers: [ProfileProvider],
  permissions: manifest.permissions,
  routes: [
    {
      mount: 'app',
      path: 'users',
      access: 'protected',
      permission: 'users.read',
      component: () => import('./pages/UsersPage.jsx'),
      title: 'Users',
      nav: { label: 'Users', icon: 'users', order: 40, group: 'Administration' },
    },
    {
      mount: 'settings',
      path: 'profile',
      access: 'protected',
      component: () => import('./pages/ProfileSettingsPage.jsx'),
      title: 'Profile',
      nav: { label: 'Profile', area: 'settings', order: 10 },
    },
  ],
});

export { ProfileProvider, useProfile } from './hooks/ProfileProvider.jsx';
export { createProfileService, toProfile } from './services/profileService.js';
