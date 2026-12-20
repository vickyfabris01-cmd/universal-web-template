import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';
import { PreferencesProvider } from './hooks/PreferencesProvider.jsx';

/** User settings: saved theme and notification preferences for each signed-in user. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  providers: [PreferencesProvider],
  routes: [
    {
      mount: 'settings',
      path: 'notifications',
      access: 'protected',
      component: () => import('./pages/NotificationSettingsPage.jsx'),
      title: 'Notifications',
      nav: { label: 'Notifications', area: 'settings', order: 40 },
    },
  ],
});

export { PreferencesProvider, usePreferences } from './hooks/PreferencesProvider.jsx';
export {
  createPreferencesService,
  mergePreferences,
  isNotificationEnabled,
  defaultPreferences,
} from './services/preferencesService.js';
export { notificationCategories, notificationChannels } from './config.js';
