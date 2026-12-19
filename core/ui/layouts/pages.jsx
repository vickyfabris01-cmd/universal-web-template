import { NavLink, Outlet } from 'react-router-dom';
import { Avatar } from '../components/data.jsx';
import { Breadcrumbs } from '../components/navigation.jsx';
import { cx } from '../utils/cx.js';
import { Logo, SkipLink } from './common.jsx';

/** Page title row with optional breadcrumbs and actions. */
export function PageHeader({ title, description, actions, breadcrumbs, className }) {
  return (
    <div className={cx('mb-8', className)}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} className="mb-3" />}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-fg">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-sm text-fg-muted">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}

/** Centred card for sign-in, registration and password recovery. Renders children, or an <Outlet /> when none. */
export function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12">
      <SkipLink />
      <Logo className="mb-8" />
      <main
        id="main"
        className="w-full max-w-md rounded-panel border border-line bg-surface p-6 shadow-panel sm:p-8"
      >
        {title && <h1 className="text-xl font-semibold text-fg">{title}</h1>}
        {subtitle && <p className="mt-1 text-sm text-fg-muted">{subtitle}</p>}
        <div className={title ? 'mt-6' : undefined}>{children ?? <Outlet />}</div>
      </main>
      {footer && <div className="mt-6 text-sm text-fg-muted">{footer}</div>}
    </div>
  );
}

/** Two-column settings page: section links on the left, the selected section in an <Outlet />. sections: [{ label, to }] */
export function SettingsLayout({ sections, title = 'Settings', description }) {
  return (
    <div>
      <PageHeader title={title} description={description} />
      <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Settings sections">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {sections.map((s) => (
              <li key={s.to}>
                <NavLink
                  to={s.to}
                  end
                  className={({ isActive }) =>
                    cx(
                      'block whitespace-nowrap rounded-control px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-surface-muted text-fg' : 'text-fg-muted hover:text-fg',
                    )
                  }
                >
                  {s.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-6">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

/** Person summary for profile pages. */
export function ProfileHeader({ name, subtitle, avatarSrc, badges, actions }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name={name} src={avatarSrc} size={64} />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-xl font-semibold text-fg">{name}</h2>
        {subtitle && <p className="text-sm text-fg-muted">{subtitle}</p>}
        {badges && <div className="mt-2 flex flex-wrap gap-2">{badges}</div>}
      </div>
      {actions}
    </div>
  );
}
