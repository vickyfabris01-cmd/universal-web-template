// @ts-check
/**
 * Notification choices shown in Settings > Notifications. Edit per project; modules that send
 * notifications use the `key` of one of these categories. `locked` categories cannot be switched off.
 */
export const notificationChannels = [
  { key: 'email', label: 'Email' },
  { key: 'inApp', label: 'In the app' },
];

export const notificationCategories = [
  {
    key: 'account',
    label: 'Account and security',
    description: 'Sign-ins, password changes and anything that affects access to your account.',
    locked: true,
  },
  {
    key: 'activity',
    label: 'Activity on your records',
    description: 'When something you own or follow changes.',
  },
  { key: 'updates', label: 'News and updates', description: 'New features and announcements.' },
];
