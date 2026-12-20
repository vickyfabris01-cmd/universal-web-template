// @ts-check
import { getSupabase } from '@core/database';
import { runQuery } from '@core/database';
import { notificationCategories, notificationChannels } from '../config.js';

/**
 * @typedef {'light'|'dark'|'system'} ThemeMode
 * @typedef {Record<string, Record<string, boolean>>} NotificationPrefs  category -> channel -> on/off
 * @typedef {{theme: ThemeMode|null, notifications: NotificationPrefs, settings: Record<string, any>}} Preferences
 */

/** Everything on by default. @returns {NotificationPrefs} */
export function defaultNotifications() {
  return Object.fromEntries(
    notificationCategories.map((c) => [
      c.key,
      Object.fromEntries(notificationChannels.map((ch) => [ch.key, true])),
    ]),
  );
}

/** @returns {Preferences} */
export const defaultPreferences = () => ({
  theme: null,
  notifications: defaultNotifications(),
  settings: {},
});

/** Fills gaps in stored data with defaults and forces locked categories on. @param {any} row @returns {Preferences} */
export function mergePreferences(row) {
  const base = defaultNotifications();
  const stored = row?.notifications ?? {};
  for (const category of Object.keys(base)) {
    for (const channel of Object.keys(base[category])) {
      if (typeof stored[category]?.[channel] === 'boolean')
        base[category][channel] = stored[category][channel];
    }
  }
  for (const c of notificationCategories)
    if (c.locked) for (const ch of Object.keys(base[c.key])) base[c.key][ch] = true;
  return {
    theme: ['light', 'dark', 'system'].includes(row?.theme) ? row.theme : null,
    notifications: base,
    settings: row?.settings && typeof row.settings === 'object' ? row.settings : {},
  };
}

/**
 * Should this person get a notification of `category` on `channel`? Other modules call this before sending.
 * Unknown categories default to on, so new notification types are not silently dropped.
 * @param {Preferences|null|undefined} preferences @param {string} category @param {string} channel
 */
export function isNotificationEnabled(preferences, category, channel) {
  const value = preferences?.notifications?.[category]?.[channel];
  return typeof value === 'boolean' ? value : true;
}

/** @param {{getClient?: () => any}} [options] */
export function createPreferencesService({ getClient = getSupabase } = {}) {
  return {
    /** @param {string} userId @returns {Promise<Preferences>} */
    async getPreferences(userId) {
      const row = await runQuery('preferences.get', () =>
        getClient().from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
      );
      return mergePreferences(row);
    },
    /** @param {string} userId @param {Preferences} prefs @returns {Promise<Preferences>} */
    async savePreferences(userId, prefs) {
      const row = await runQuery('preferences.save', () =>
        getClient()
          .from('user_preferences')
          .upsert(
            {
              user_id: userId,
              theme: prefs.theme,
              notifications: prefs.notifications,
              settings: prefs.settings,
            },
            { onConflict: 'user_id' },
          )
          .select('*')
          .single(),
      );
      return mergePreferences(row);
    },
  };
}
