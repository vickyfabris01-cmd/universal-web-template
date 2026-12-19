import { Link } from 'react-router-dom';
import { appConfig } from '../../config/app.config.js';
import { cx } from '../utils/cx.js';

/** Centres content and sets the page gutters. */
export function Container({ as: Tag = 'div', size = 'lg', className, children }) {
  const widths = { sm: 'max-w-2xl', md: 'max-w-4xl', lg: 'max-w-6xl', xl: 'max-w-7xl' };
  return (
    <Tag className={cx('mx-auto w-full px-4 sm:px-6 lg:px-8', widths[size], className)}>
      {children}
    </Tag>
  );
}

/** Brand mark from appConfig: an image when configured, otherwise the short name in a badge. */
export function Logo({ className, showName = true }) {
  const { brand, name, shortName } = appConfig;
  return (
    <Link
      to="/"
      className={cx(
        'inline-flex items-center gap-2.5 font-display font-semibold text-fg',
        className,
      )}
    >
      {brand.logo.src ? (
        <img src={brand.logo.src} alt="" className="h-8 w-auto" />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-8 min-w-8 items-center justify-center rounded-control bg-brand-600 px-1.5 text-xs font-bold text-white"
        >
          {brand.logo.text || shortName}
        </span>
      )}
      {showName && <span>{name}</span>}
    </Link>
  );
}

export function SkipLink({ href = '#main' }) {
  return (
    <a
      href={href}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-fg focus:shadow-overlay"
    >
      Skip to main content
    </a>
  );
}
