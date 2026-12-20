# User management

A profile for every user, an administrator user list, and account suspension.

## What it provides

- `ProfileProvider` / `useProfile()`: the signed-in user's profile with `update()`.
- Settings > Profile: name, phone, optional picture (needs an `avatars` bucket, see `appConfig.storage`).
- `/app/users` (permission `users.read`): search, status filter, paging, roles dialog (needs `roles.assign`), suspend and reactivate (needs `users.manage`).
- `createProfileService()`.

## Depends on

`authentication` (who is signed in) and `roles-permissions` (permission checks in the database and the roles dialog). Uses the storage adapter for avatars.

## Database

- `profiles`: created automatically at sign-up by a trigger; existing users are backfilled.
- People can edit only `full_name`, `phone` and `avatar_url` (column-level grants). Status changes go through `set_user_status()`, which checks `users.manage`, blocks self-suspension, protects administrators, and bans the Supabase login.
- Migration 002 creates the `avatars` storage bucket with per-user folder policies.

## Notes

- Suspension signs the person out on screen immediately and bans the login in Supabase. An already-issued access token works until it expires (default one hour).
- The profile email is a synced copy of `auth.users.email`; change it through Supabase Auth.
