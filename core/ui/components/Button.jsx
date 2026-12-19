import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../utils/cx.js';
import { Spinner } from './Spinner.jsx';

const base =
  'inline-flex items-center justify-center rounded-control font-medium transition-colors disabled:pointer-events-none disabled:opacity-50';

const variants = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800',
  secondary: 'border border-line-strong bg-surface text-fg hover:bg-surface-muted',
  ghost: 'text-fg hover:bg-surface-muted',
  danger: 'bg-danger text-white hover:opacity-90 dark:text-bg',
  link: 'text-brand-700 underline-offset-4 hover:underline dark:text-brand-300',
};

const sizes = {
  sm: 'h-8 gap-1.5 px-3 text-sm',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2 px-6 text-base',
};

/** Class names for anything that should look like a button (links, menu items). */
export function buttonClasses({ variant = 'primary', size = 'md', className } = {}) {
  return cx(base, variants[variant], variant !== 'link' && sizes[size], className);
}

/**
 * Props: variant (primary | secondary | ghost | danger | link), size (sm | md | lg),
 * loading, leftIcon, rightIcon. All other props go to the <button>.
 */
export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...rest}
    >
      {loading ? <Spinner size="sm" label="Working" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});

/** A react-router Link styled as a button. */
export function LinkButton({ variant = 'primary', size = 'md', className, ...rest }) {
  return <Link className={buttonClasses({ variant, size, className })} {...rest} />;
}

/** Visually joins related buttons. */
export function ButtonGroup({ children, className, label }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx(
        'inline-flex [&>*]:rounded-none [&>*:first-child]:rounded-l-control [&>*:last-child]:rounded-r-control [&>*:not(:first-child)]:-ml-px',
        className,
      )}
    >
      {children}
    </div>
  );
}
