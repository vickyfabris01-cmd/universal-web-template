import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { ThemeToggle } from '../components/ThemeToggle.jsx';
import { Breadcrumbs } from '../components/navigation.jsx';
import { cx } from '../utils/cx.js';
import { Logo, SkipLink } from './common.jsx';

/** items: [{ label, to, icon?, group?, end? }]. Items sharing a `group` get a heading. `end` makes a link active only on its exact path. */
export function Sidebar({ items, onNavigate, className }) {
  const groups = [];
  for (const item of items) {
    const title = item.group ?? '';
    let group = groups.find((g) => g.title === title);
    if (!group) groups.push((group = { title, items: [] }));
    group.items.push(item);
  }
  return (
    <nav
      aria-label="Application"
      className={cx('flex flex-col gap-6 overflow-y-auto p-4', className)}
    >
      {groups.map((group) => (
        <div key={group.title}>
          {group.title && (
            <p className="mb-1 px-3 text-xs font-medium text-fg-subtle">{group.title}</p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={Boolean(item.end)}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium',
                      isActive
                        ? 'bg-brand-600/10 text-brand-800 dark:bg-brand-400/15 dark:text-brand-100'
                        : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                    )
                  }
                >
                  {item.icon && <Icon name={item.icon} size={18} />}
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Top bar of the application. Put the user menu or account button in `children`. */
export function AppHeader({ onMenuClick, breadcrumbs, children }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="inline-flex h-9 w-9 items-center justify-center rounded-control text-fg-muted hover:bg-surface-muted lg:hidden"
      >
        <Icon name="menu" />
      </button>
      <div className="min-w-0 flex-1">{breadcrumbs && <Breadcrumbs items={breadcrumbs} />}</div>
      <ThemeToggle />
      {children}
    </header>
  );
}

/**
 * Layout route for signed-in areas: sidebar (drawer on small screens), header and content.
 * `navItems` usually comes from routeRegistry.navigation('app').
 */
export function AppShell({ navItems = [], breadcrumbs, headerContent }) {
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawer(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <SkipLink />
      <aside className="hidden border-r border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-screen">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Logo />
        </div>
        <Sidebar items={navItems} className="h-[calc(100vh-4rem)]" />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-fg/50"
            onClick={() => setDrawer(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="relative h-full w-72 max-w-[85vw] bg-surface shadow-overlay"
          >
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Logo />
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label="Close navigation"
                className="rounded p-1 text-fg-muted hover:bg-surface-muted"
              >
                <Icon name="x" />
              </button>
            </div>
            <Sidebar items={navItems} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <AppHeader onMenuClick={() => setDrawer(true)} breadcrumbs={breadcrumbs}>
          {headerContent}
        </AppHeader>
        <main id="main" className="px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
