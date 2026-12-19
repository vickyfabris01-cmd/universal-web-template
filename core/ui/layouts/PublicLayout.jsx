import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { appConfig } from '../../config/app.config.js';
import { Icon } from '../components/Icon.jsx';
import { ThemeToggle } from '../components/ThemeToggle.jsx';
import { LinkButton } from '../components/Button.jsx';
import { cx } from '../utils/cx.js';
import { Container, Logo, SkipLink } from './common.jsx';

const linkClass = ({ isActive }) =>
  cx(
    'rounded-control px-3 py-2 text-sm font-medium',
    isActive ? 'text-fg' : 'text-fg-muted hover:text-fg',
  );

/** Top navigation for public pages. items: [{ label, to }]. `action` is an optional call-to-action: { label, to }. */
export function SiteHeader({ items = [], action }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {action && (
            <LinkButton to={action.to} size="sm" className="hidden md:inline-flex">
              {action.label}
            </LinkButton>
          )}
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-control text-fg-muted hover:bg-surface-muted md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? 'x' : 'menu'} />
          </button>
        </div>
      </Container>
      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="border-t border-line md:hidden">
          <Container className="flex flex-col py-3">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={linkClass}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            {action && (
              <LinkButton to={action.to} className="mt-3" onClick={() => setOpen(false)}>
                {action.label}
              </LinkButton>
            )}
          </Container>
        </nav>
      )}
    </header>
  );
}

/** groups: [{ title, links: [{ label, to }] }] */
export function SiteFooter({ groups = [] }) {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <Container className="grid gap-10 py-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-fg-muted">{appConfig.description}</p>
        </div>
        {groups.map((group) => (
          <div key={group.title}>
            <h2 className="text-sm font-semibold text-fg">{group.title}</h2>
            <ul className="mt-3 space-y-2">
              {group.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-fg-muted hover:text-fg">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <div className="border-t border-line">
        <Container className="py-5 text-sm text-fg-subtle">
          © {new Date().getFullYear()} {appConfig.name}
        </Container>
      </div>
    </footer>
  );
}

/** Layout route for public websites: header, page, footer. */
export function PublicLayout({ navItems = [], action, footerGroups = [] }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <SiteHeader items={navItems} action={action} />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter groups={footerGroups} />
    </div>
  );
}
