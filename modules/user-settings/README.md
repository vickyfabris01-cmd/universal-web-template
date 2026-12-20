# User settings

Per-user preferences saved in the database.

## What it provides

- `PreferencesProvider` / `usePreferences()`: `preferences` (`theme`, `notifications`, `settings`), `loaded`, and `update(patch)`.
- Applies the saved theme after sign-in and saves theme changes made anywhere in the app (for example Settings > Appearance).
- Settings > Notifications: per-category email and in-app switches. Categories live in `config.js`; `locked` ones (account and security) are always on.
- `isNotificationEnabled(preferences, category, channel)` for modules that send notifications.
- A general `settings` object for small per-user options: `update({ settings: { compactTables: true } })`.

## Depends on

`authentication`. Reads the theme through the core `ThemeProvider`.

## Database

`user_preferences`: one row per user, with row-level security so people can only read and write their own. Size limits stop runaway data.
