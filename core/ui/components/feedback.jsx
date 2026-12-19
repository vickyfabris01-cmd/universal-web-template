import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cx } from '../utils/cx.js';
import { Icon } from './Icon.jsx';

const tones = {
  info: { box: 'border-info/30 bg-info-soft text-fg', icon: 'info', iconColor: 'text-info' },
  success: {
    box: 'border-success/30 bg-success-soft text-fg',
    icon: 'check-circle',
    iconColor: 'text-success',
  },
  warning: {
    box: 'border-warning/30 bg-warning-soft text-fg',
    icon: 'alert',
    iconColor: 'text-warning',
  },
  danger: {
    box: 'border-danger/30 bg-danger-soft text-fg',
    icon: 'alert',
    iconColor: 'text-danger',
  },
};

/** Inline message. Urgent tones (danger, warning) are announced immediately. */
export function Alert({ tone = 'info', title, children, onClose, className }) {
  const t = tones[tone];
  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={cx('flex gap-3 rounded-panel border p-4 text-sm', t.box, className)}
    >
      <Icon name={t.icon} className={cx('mt-0.5', t.iconColor)} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cx(title && 'mt-1', 'text-fg-muted')}>{children}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="-m-1 rounded p-1 text-fg-muted hover:bg-surface/60"
        >
          <Icon name="x" size={16} />
        </button>
      )}
    </div>
  );
}

const badgeTones = {
  neutral: 'bg-surface-muted text-fg-muted',
  brand: 'bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-100',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

export function Badge({ tone = 'neutral', children, className }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cx('animate-pulse rounded-control bg-surface-muted', className)}
    />
  );
}

/** Shown when a list or page has nothing yet. Say what to do next. */
export function EmptyState({ icon = 'inbox', title, description, action, className }) {
  return (
    <div className={cx('flex flex-col items-center px-6 py-12 text-center', className)}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-fg-muted">
        <Icon name={icon} size={24} />
      </span>
      <h3 className="mt-4 text-base font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------- Toasts ---------- */

const ToastContext = createContext(null);
let toastCounter = 0;

/** Wrap the app once. Use `const toast = useToast(); toast({ title: 'Saved', tone: 'success' })`. */
export function ToastProvider({ children, defaultDuration = 5000 }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, tone = 'info', duration = defaultDuration }) => {
      const id = ++toastCounter;
      setToasts((list) => [...list, { id, title, description, tone }]);
      if (duration > 0)
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), duration),
        );
      return id;
    },
    [defaultDuration, dismiss],
  );

  useEffect(() => {
    const active = timers.current;
    return () => active.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo(() => Object.assign(toast, { dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-end gap-2 p-4 sm:p-6"
      >
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto w-full max-w-sm shadow-overlay">
            <Alert
              tone={t.tone}
              title={t.title}
              onClose={() => dismiss(t.id)}
              className="bg-surface"
            >
              {t.description}
            </Alert>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>.');
  return ctx;
}
