# Authentication

Sign up, sign in, password recovery, email verification and session state, using Supabase Auth directly.

## What it provides

- Screens: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, and Settings > Account (change password, sign out).
- `AuthProvider` / `useAuth()`: `user`, `session`, `status`, `isAuthenticated`, `configured`, and `signIn`, `signUp`, `signOut`, `sendPasswordReset`, `updatePassword`, `resendVerification`.
- Feeds the core access context, so `access: 'protected'` and `'guest'` routes work. Other modules refine it (Roles adds `can()`).
- A header user menu (Sign out) through the `headerActions` slot.
- `createAuthService()` and friendly `AuthError` messages.

## Depends on

Nothing but the core. Supabase Auth must be configured (see `module.json` setup).

## Configuration

`config.js`: `allowRegistration`, `minPasswordLength`.

## Behaviour worth knowing

- Password reset responses never reveal whether an email has an account.
- The recovery link signs the user in temporarily; `/reset-password` is public so the guest guard does not bounce them.
- Without Supabase variables the screens render with a notice instead of failing.
- Supabase sessions persist in the browser's local storage and refresh automatically.

## Database

None. Supabase manages `auth.users`; profiles are created by the User Management module.
