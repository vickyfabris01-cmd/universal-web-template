import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createRouteRegistry } from '@core/routing';
import { ConfigError } from '@core/services';
import {
  ModuleProviders,
  createPermissionRegistry,
  defineModule,
  hasModule,
  registerModules,
  sortModules,
} from '@core/app/moduleRuntime.jsx';

const mod = (name, extra = {}) => defineModule({ name, version: '0.1.0', ...extra });

describe('defineModule', () => {
  it('validates name, version and permissions, and applies defaults', () => {
    expect(() => defineModule({ name: 'Bad', version: '1.0.0' })).toThrow(ConfigError);
    expect(() => defineModule({ name: 'ok', version: '1.0' })).toThrow(/version/);
    expect(() => mod('ok', { permissions: [{ key: 'a.read' }, { key: 'a.read' }] })).toThrow(
      /duplicate/,
    );
    const m = mod('ok');
    expect(m).toMatchObject({ dependsOn: [], routes: [], permissions: [], providers: [] });
    expect(Object.isFrozen(m)).toBe(true);
  });
});

describe('sortModules', () => {
  it('orders dependencies first and is stable', () => {
    const order = sortModules([
      mod('users', { dependsOn: ['roles', 'auth'] }),
      mod('roles', { dependsOn: ['auth'] }),
      mod('auth'),
    ]);
    expect(order.map((m) => m.name)).toEqual(['auth', 'roles', 'users']);
  });

  it('fails clearly for a missing dependency or a cycle', () => {
    expect(() => sortModules([mod('a', { dependsOn: ['ghost'] })])).toThrow(/needs module "ghost"/);
    expect(() =>
      sortModules([mod('a', { dependsOn: ['b'] }), mod('b', { dependsOn: ['a'] })]),
    ).toThrow(/Circular/);
  });
});

describe('registerModules', () => {
  it('registers routes and permissions, grouped by module', () => {
    const routeRegistry = createRouteRegistry();
    const permissions = createPermissionRegistry();
    const ordered = registerModules(
      [
        mod('users', {
          dependsOn: ['auth'],
          routes: [{ path: 'users', mount: 'app', nav: { label: 'Users' } }],
          permissions: [{ key: 'users.read', description: 'Read' }],
        }),
        mod('auth', {
          routes: [{ path: '/login' }],
          permissions: [{ key: 'auth.admin', description: 'Admin' }],
        }),
      ],
      { routeRegistry, permissions },
    );
    expect(ordered.map((m) => m.name)).toEqual(['auth', 'users']);
    expect(permissions.has('users.read')).toBe(true);
    expect(Object.keys(permissions.grouped()).sort()).toEqual(['auth', 'users']);
    expect(permissions.all().find((p) => p.key === 'users.read').module).toBe('users');
    expect(routeRegistry.orphans().map((r) => r.path)).toEqual(['users']);
  });

  it('rejects the same permission declared twice', () => {
    const p = [{ key: 'x.read', description: 'x' }];
    expect(() =>
      registerModules([mod('a', { permissions: p }), mod('b', { permissions: p })], {
        routeRegistry: createRouteRegistry(),
        permissions: createPermissionRegistry(),
      }),
    ).toThrow(/both "a" and "b"/);
  });
});

describe('providers and helpers', () => {
  it('nests providers outermost first, in module order', () => {
    const wrap = (label) => {
      const Wrapper = ({ children }) => <div data-testid={label}>{children}</div>;
      return Wrapper;
    };
    const modules = [
      mod('a', { providers: [wrap('A1'), wrap('A2')] }),
      mod('b', { providers: [wrap('B')] }),
    ];
    render(
      <ModuleProviders modules={modules}>
        <span>content</span>
      </ModuleProviders>,
    );
    const a1 = screen.getByTestId('A1');
    expect(a1).toContainElement(screen.getByTestId('A2'));
    expect(screen.getByTestId('A2')).toContainElement(screen.getByTestId('B'));
    expect(screen.getByTestId('B')).toContainElement(screen.getByText('content'));
  });

  it('hasModule checks by name', () => {
    expect(hasModule([mod('a')], 'a')).toBe(true);
    expect(hasModule([mod('a')], 'b')).toBe(false);
  });
});
