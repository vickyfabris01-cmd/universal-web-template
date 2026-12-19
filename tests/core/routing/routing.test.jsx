import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  RouterProvider,
  createMemoryRouter,
} from 'react-router-dom';
import {
  AccessProvider,
  RouteGuard,
  createRouteRegistry,
  flattenRoutes,
  joinPaths,
  toRouteObject,
} from '@core/routing';

const renderGuarded = (guardProps, access, path = '/secret') =>
  render(
    <AccessProvider value={access}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<div>login page</div>} />
          <Route path="/app" element={<div>app home</div>} />
          <Route path="/secret" element={<RouteGuard {...guardProps}>secret content</RouteGuard>} />
        </Routes>
      </MemoryRouter>
    </AccessProvider>,
  );

describe('RouteGuard', () => {
  it('lets anyone view public routes', () => {
    renderGuarded({ access: 'public' }, {});
    expect(screen.getByText('secret content')).toBeInTheDocument();
  });

  it('redirects anonymous visitors from protected routes to login', () => {
    renderGuarded({ access: 'protected' }, {});
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('shows protected content to signed-in users', () => {
    renderGuarded({ access: 'protected' }, { isAuthenticated: true });
    expect(screen.getByText('secret content')).toBeInTheDocument();
  });

  it('shows a loading state while access is resolving', () => {
    renderGuarded({ access: 'protected' }, { status: 'loading' });
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('secret content')).not.toBeInTheDocument();
  });

  it('sends signed-in users away from guest-only routes', () => {
    renderGuarded({ access: 'guest' }, { isAuthenticated: true });
    expect(screen.getByText('app home')).toBeInTheDocument();
  });

  it('enforces permissions', () => {
    renderGuarded(
      { access: 'protected', permission: 'billing.read' },
      { isAuthenticated: true, can: () => false },
    );
    expect(screen.getByText(/don.t have access/i)).toBeInTheDocument();
    renderGuarded(
      { access: 'protected', permission: 'billing.read' },
      { isAuthenticated: true, can: (p) => p === 'billing.read' },
    );
    expect(screen.getAllByText('secret content')).toHaveLength(1);
  });
});

describe('route registry', () => {
  it('joins paths', () => {
    expect(joinPaths('/', 'app')).toBe('/app');
    expect(joinPaths('/app', 'settings')).toBe('/app/settings');
    expect(joinPaths('/app', '/login')).toBe('/login');
    expect(joinPaths('/', '')).toBe('/');
  });

  it('flattens nested routes with full paths', () => {
    const flat = flattenRoutes([
      { path: '/app', children: [{ index: true }, { path: 'users', children: [{ path: ':id' }] }] },
    ]);
    expect(flat.map((r) => r.fullPath)).toEqual(['/app', '/app', '/app/users', '/app/users/:id']);
  });

  it('builds sorted navigation per area from every source', () => {
    const registry = createRouteRegistry()
      .add('core', [
        { path: '/app', children: [{ path: 'reports', nav: { label: 'Reports', order: 20 } }] },
      ])
      .add('users', [
        {
          path: '/app/users',
          nav: { label: 'Users', order: 10 },
          access: 'protected',
          permission: 'users.read',
        },
        { path: '/', nav: { label: 'Home', area: 'public' } },
      ]);
    const nav = registry.navigation('app');
    expect(nav.map((n) => n.label)).toEqual(['Users', 'Reports']);
    expect(nav[0]).toMatchObject({
      to: '/app/users',
      access: 'protected',
      permission: 'users.read',
    });
    expect(registry.navigation('public').map((n) => n.label)).toEqual(['Home']);
    registry.remove('users');
    expect(registry.navigation('app')).toHaveLength(1);
  });
});

describe('createAppRouter / toRouteObject', () => {
  it('wraps non-public routes in a guard and carries metadata', () => {
    const obj = toRouteObject({ path: '/a', element: <div />, access: 'protected', title: 'A' });
    expect(obj.handle).toMatchObject({ title: 'A', access: 'protected' });
    expect(obj.element.type).toBe(RouteGuard);
  });

  it('renders nested routes and lazy pages end to end', async () => {
    const routes = [
      {
        path: '/',
        element: (
          <div>
            layout <Outlet />
          </div>
        ),
        children: [{ path: 'lazy', component: async () => ({ default: () => <p>lazy page</p> }) }],
      },
    ];
    const router = createMemoryRouter(
      routes.map((r) => toRouteObject(r)),
      { initialEntries: ['/lazy'] },
    );
    render(<RouterProvider router={router} />);
    expect(await screen.findByText('lazy page')).toBeInTheDocument();
    expect(screen.getByText(/layout/)).toBeInTheDocument();
  });
});
