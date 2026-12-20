import { Navigate } from 'react-router-dom';
import { createRouteRegistry, useAccess } from '../routing/index.js';
import { AppShell, EmptyState, PublicLayout, SettingsLayout } from '../ui/index.js';
import { Slot } from './moduleRuntime.jsx';
import {
  AppearanceSettings,
  DashboardPage,
  HomePage,
  NotFoundPage,
  ShowcasePage,
} from './pages/index.js';

/** The registry the core and every module add their routes to. */
export const routeRegistry = createRouteRegistry();

const publicNav = [
  { label: 'Home', to: '/' },
  { label: 'Components', to: '/components' },
];

/**
 * Should /app require sign-in? Yes when the Authentication module is installed and there is a backend
 * to sign in to. With no Supabase configured in development, the area stays open so the demo works;
 * in production it always fails closed.
 */
export function shouldProtectApp({ authInstalled, supabaseConfigured, isProduction }) {
  return Boolean(authInstalled && (supabaseConfigured || isProduction));
}

/** Sidebar built from the registry at render time, so modules appear as soon as they register. */
function CoreAppShell() {
  const { can, isAuthenticated } = useAccess();
  const navItems = routeRegistry
    .navigation('app')
    .filter(
      (item) =>
        (!item.permission || can(item.permission)) &&
        (item.access !== 'protected' || isAuthenticated),
    );
  return <AppShell navItems={navItems} headerContent={<Slot name="headerActions" />} />;
}

function CoreSettingsLayout() {
  const { can } = useAccess();
  const sections = routeRegistry
    .navigation('settings')
    .filter((s) => !s.permission || can(s.permission));
  return (
    <SettingsLayout sections={sections} description="Manage your account and how the app looks." />
  );
}

function SettingsIndex() {
  const first = routeRegistry.navigation('settings')[0];
  if (first) return <Navigate to={first.to} replace />;
  return (
    <EmptyState
      icon="settings"
      title="No settings yet"
      description="Settings sections appear here as modules add them."
    />
  );
}

/** Registers (or re-registers) the core's own routes. Call again once you know whether /app is protected. */
export function registerCoreRoutes({ protectApp = false } = {}) {
  routeRegistry.add('core', [
    {
      path: '/',
      element: (
        <PublicLayout
          navItems={publicNav}
          action={{ label: 'Open dashboard', to: '/app' }}
          footerGroups={[{ title: 'Explore', links: publicNav }]}
        />
      ),
      children: [
        { index: true, element: <HomePage />, title: 'Home' },
        { path: 'components', element: <ShowcasePage />, title: 'Components' },
        { path: '*', element: <NotFoundPage />, title: 'Page not found' },
      ],
    },
    {
      id: 'app',
      path: '/app',
      element: <CoreAppShell />,
      access: protectApp ? 'protected' : 'public',
      children: [
        {
          index: true,
          element: <DashboardPage />,
          title: 'Overview',
          nav: { label: 'Overview', icon: 'dashboard', order: 10 },
        },
        {
          id: 'settings',
          path: 'settings',
          element: <CoreSettingsLayout />,
          nav: { label: 'Settings', icon: 'settings', order: 90, group: 'Account' },
          children: [{ index: true, element: <SettingsIndex /> }],
        },
      ],
    },
    // Modules add more sections to Settings the same way (mount: 'settings').
    {
      mount: 'settings',
      path: 'appearance',
      element: <AppearanceSettings />,
      title: 'Appearance',
      nav: { label: 'Appearance', area: 'settings', order: 20 },
    },
  ]);
}

registerCoreRoutes();
