import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AccessProvider, createRouteRegistry, useAccess } from '@core/routing';

describe('route mounting', () => {
  const build = () =>
    createRouteRegistry()
      .add('core', [
        {
          id: 'app',
          path: '/app',
          children: [{ id: 'settings', path: 'settings', children: [] }, { index: true }],
        },
      ])
      .add('users', [{ mount: 'app', path: 'users', nav: { label: 'Users', order: 5 } }])
      .add('prefs', [
        {
          mount: 'settings',
          path: 'notifications',
          nav: { label: 'Notifications', area: 'settings' },
        },
      ])
      .add('login', [{ path: '/login', access: 'guest' }]);

  it('attaches mounted routes under the route with that id, at any depth', () => {
    const all = build().all();
    expect(all.map((r) => r.path)).toEqual(['/app', '/login']);
    const app = all[0];
    expect(app.children.map((c) => c.path ?? 'index')).toEqual(['settings', 'index', 'users']);
    expect(app.children[0].children.map((c) => c.path)).toEqual(['notifications']);
  });

  it('computes full paths for navigation, including mounted routes', () => {
    const registry = build();
    expect(registry.navigation('app')).toEqual([
      expect.objectContaining({ label: 'Users', to: '/app/users' }),
    ]);
    expect(registry.navigation('settings')[0]).toMatchObject({
      label: 'Notifications',
      to: '/app/settings/notifications',
    });
  });

  it('does not mutate registered routes and reports orphans', () => {
    const core = [{ id: 'app', path: '/app' }];
    const registry = createRouteRegistry()
      .add('core', core)
      .add('x', [{ mount: 'nowhere', path: 'lost' }]);
    registry.all();
    expect(core[0].children).toBeUndefined();
    expect(registry.orphans().map((r) => r.path)).toEqual(['lost']);
  });
});

describe('AccessProvider nesting', () => {
  it('lets inner providers refine the outer one', () => {
    function Show() {
      const a = useAccess();
      return <p>{`${a.isAuthenticated}|${a.status}|${a.can('x.y')}`}</p>;
    }
    const outer = { isAuthenticated: true, user: { id: '1' } };
    const inner = { can: (k) => k === 'x.y' };
    render(
      <AccessProvider value={outer}>
        <AccessProvider value={inner}>
          <Show />
        </AccessProvider>
      </AccessProvider>,
    );
    expect(screen.getByText('true|ready|true')).toBeInTheDocument();
  });
});
