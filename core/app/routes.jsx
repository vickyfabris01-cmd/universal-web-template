import { createRouteRegistry } from '../routing/index.js';
import { AppShell, PublicLayout, SettingsLayout } from '../ui/index.js';
import {
  AppearanceSettings,
  DashboardPage,
  HomePage,
  NotFoundPage,
  ProfileSettings,
  SettingsIndex,
  ShowcasePage,
} from './pages/index.js';

/** The registry the core and every module add their routes to. */
export const routeRegistry = createRouteRegistry();

const publicNav = [
  { label: 'Home', to: '/' },
  { label: 'Components', to: '/components' },
];
const settingsSections = [
  { label: 'Profile', to: '/app/settings/profile' },
  { label: 'Appearance', to: '/app/settings/appearance' },
];

/** Reads the registry at render time, so modules added later appear in the sidebar. */
function CoreAppShell() {
  const navItems = routeRegistry
    .navigation('app')
    .map((item) => ({ ...item, icon: item.icon, group: item.group }));
  return <AppShell navItems={navItems} />;
}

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
    // Demo area. A project with sign-in changes `access` to 'protected' once the Authentication module is added.
    path: '/app',
    element: <CoreAppShell />,
    access: 'public',
    children: [
      {
        index: true,
        element: <DashboardPage />,
        title: 'Overview',
        nav: { label: 'Overview', icon: 'dashboard', order: 10 },
      },
      {
        path: 'settings',
        element: (
          <SettingsLayout
            sections={settingsSections}
            description="Manage your profile and how the app looks."
          />
        ),
        nav: { label: 'Settings', icon: 'settings', order: 90 },
        children: [
          { index: true, element: <SettingsIndex /> },
          { path: 'profile', element: <ProfileSettings />, title: 'Profile' },
          { path: 'appearance', element: <AppearanceSettings />, title: 'Appearance' },
        ],
      },
    ],
  },
]);
