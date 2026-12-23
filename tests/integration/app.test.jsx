import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import {
  AppProviders,
  installedModules,
  permissionRegistry,
  registerCoreRoutes,
  registerModules,
  routeRegistry,
} from '@core/app';
import { resetEnvCache } from '@core/config';
import { setSupabaseClient } from '@core/database';
import { createAppRouter } from '@core/routing';
import { createFakeSupabase } from '@core/testing/fakeSupabase.js';
import { RouteErrorPage } from '@core/app/pages';

const me = { id: 'me', email: 'me@b.co', user_metadata: { full_name: 'Amina Wanjiku' } };
const profileRow = (id, name, status = 'active') => ({
  id,
  email: `${name.split(' ')[0].toLowerCase()}@b.co`,
  full_name: name,
  phone: null,
  avatar_url: null,
  status,
  created_at: '2026-01-01T00:00:00Z',
});

/** A Supabase stand-in with one signed-in (or signed-out) person and a few rows. */
function backend({ session = { user: me }, permissions = [] } = {}) {
  const calls = { rpc: [], signOut: 0 };
  const { client, log } = createFakeSupabase({
    tables: {
      profiles: (ops) => {
        const names = ops.map((o) => o[0]);
        if (names.includes('maybeSingle'))
          return { data: profileRow('me', 'Amina Wanjiku'), error: null };
        return {
          data: [profileRow('u2', 'Brian Otieno'), profileRow('me', 'Amina Wanjiku')],
          count: 2,
          error: null,
        };
      },
      user_roles: { data: [], error: null },
      user_preferences: { data: null, error: null },
      roles: {
        data: [
          {
            id: 'r1',
            key: 'admin',
            name: 'Administrator',
            description: null,
            is_system: true,
            role_permissions: [{ permission_key: '*' }],
          },
        ],
        error: null,
      },
    },
    rpc: {
      my_permissions: () => ({ data: permissions, error: null }),
    },
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => {
        calls.signOut += 1;
        return { error: null };
      },
    },
  });
  return { client, log, calls };
}

function mountApp(path, { protectApp = true } = {}) {
  registerCoreRoutes({ protectApp });
  const router = createAppRouter(routeRegistry.all(), {
    errorElement: <RouteErrorPage />,
    createRouter: (routes) => createMemoryRouter(routes, { initialEntries: [path] }),
  });
  const modules = registerModules(installedModules, { routeRegistry });
  return render(
    <AppProviders modules={modules}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

beforeAll(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');
  resetEnvCache();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvCache();
  setSupabaseClient(null);
});
beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
});
afterEach(() => setSupabaseClient(null));

describe('the real app with every identity module installed', () => {
  it('registers all modules, their permissions and their screens without orphans', () => {
    const modules = registerModules(installedModules, { routeRegistry });
    registerCoreRoutes({ protectApp: true });
    expect(modules.map((m) => m.name).slice(0, 2)).toEqual(['authentication', 'roles-permissions']);
    expect(modules.length).toBeGreaterThanOrEqual(15);
    const keys = permissionRegistry.all().map((p) => p.key);
    expect(keys.length).toBeGreaterThanOrEqual(16);
    expect(keys).toEqual(expect.arrayContaining(['reports.read', 'export.run', 'orders.manage']));
    expect(routeRegistry.orphans()).toEqual([]);
    expect(routeRegistry.navigation('settings').map((s) => s.label)).toEqual([
      'Profile',
      'Appearance',
      'Account',
      'Notifications',
    ]);
    expect(routeRegistry.navigation('app').map((n) => n.label)).toEqual(
      expect.arrayContaining([
        'Overview',
        'Users',
        'Roles',
        'Content',
        'Audit log',
        'Products',
        'Settings',
      ]),
    );
  });

  it('sends a signed-out visitor from /app to the sign-in page', async () => {
    setSupabaseClient(backend({ session: null }).client);
    mountApp('/app');
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByText('Active users')).not.toBeInTheDocument();
  });

  it('lets an administrator open the user list, sees admin navigation and signs out from the header', async () => {
    const { client, calls } = backend({ permissions: ['*'] });
    setSupabaseClient(client);
    mountApp('/app/users');
    expect(await screen.findByText('Brian Otieno')).toBeInTheDocument();
    const nav = screen.getAllByRole('navigation', { name: 'Application' })[0];
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(
      expect.arrayContaining(['Overview', 'Users', 'Roles', 'Content', 'Audit log', 'Settings']),
    );
    expect(screen.getByText('me@b.co')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Sign out' })[0]);
    expect(calls.signOut).toBe(1);
  });

  it('shows "no access" and hides admin links for a member without permissions', async () => {
    setSupabaseClient(backend({ permissions: [] }).client);
    mountApp('/app/users');
    expect(await screen.findByText(/don.t have access/i)).toBeInTheDocument();
    expect(screen.queryByText('Brian Otieno')).not.toBeInTheDocument();
    const nav = screen.getAllByRole('navigation', { name: 'Application' })[0];
    expect(within(nav).queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Roles' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });

  it('honours wildcard grants: users.* opens the list but not roles', async () => {
    setSupabaseClient(backend({ permissions: ['users.*'] }).client);
    mountApp('/app/users');
    expect(await screen.findByText('Brian Otieno')).toBeInTheDocument();
    const nav = screen.getAllByRole('navigation', { name: 'Application' })[0];
    expect(within(nav).getByRole('link', { name: 'Users' })).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Roles' })).not.toBeInTheDocument();
  });

  it('shows the profile loaded from the database in Settings, with all settings sections', async () => {
    setSupabaseClient(backend().client);
    mountApp('/app/settings');
    expect(await screen.findByLabelText(/full name/i)).toHaveValue('Amina Wanjiku');
    const sections = screen.getByRole('navigation', { name: 'Settings sections' });
    expect(
      within(sections)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Profile', 'Appearance', 'Account', 'Notifications']);
    await userEvent.click(within(sections).getByRole('link', { name: 'Notifications' }));
    expect(
      await screen.findByRole('switch', { name: 'News and updates: Email' }),
    ).toBeInTheDocument();
  });

  it('keeps /app open in demo mode when sign-in is not enforced', async () => {
    setSupabaseClient(backend({ session: null }).client);
    mountApp('/app', { protectApp: false });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Overview', level: 1 })).toBeInTheDocument(),
    );
  });
});
