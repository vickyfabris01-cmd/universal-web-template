import { defineModule } from '@core/app/moduleRuntime.jsx';
import manifest from './module.json';
import { authConfig } from './config.js';
import { AuthProvider } from './hooks/AuthProvider.jsx';
import { UserMenu } from './components/UserMenu.jsx';

const page = (name) => () => import('./pages/AuthPages.jsx').then((m) => ({ default: m[name] }));

/** Authentication: session state, sign-in screens and the access context the route guards rely on. */
export default defineModule({
  name: manifest.name,
  version: manifest.version,
  dependsOn: Object.keys(manifest.dependencies),
  providers: [AuthProvider],
  slots: { headerActions: [UserMenu] },
  routes: [
    { path: '/login', access: 'guest', component: page('LoginPage'), title: 'Sign in' },
    ...(authConfig.allowRegistration
      ? [
          {
            path: '/register',
            access: 'guest',
            component: page('RegisterPage'),
            title: 'Create an account',
          },
        ]
      : []),
    {
      path: '/forgot-password',
      access: 'guest',
      component: page('ForgotPasswordPage'),
      title: 'Reset password',
    },
    // Public on purpose: the recovery link signs the user in, and a guest-only guard would bounce them away.
    {
      path: '/reset-password',
      access: 'public',
      component: page('ResetPasswordPage'),
      title: 'Choose a new password',
    },
    {
      path: '/verify-email',
      access: 'public',
      component: page('VerifyEmailPage'),
      title: 'Confirm your email',
    },
    {
      mount: 'settings',
      path: 'account',
      access: 'protected',
      component: page('AccountSettingsPage'),
      title: 'Account',
      nav: { label: 'Account', area: 'settings', order: 30 },
    },
  ],
});

export { AuthProvider, useAuth } from './hooks/AuthProvider.jsx';
export { createAuthService } from './services/authService.js';
export { AuthError, toAuthError } from './services/errors.js';
export { authConfig } from './config.js';
