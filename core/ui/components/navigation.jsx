import { createContext, useCallback, useContext, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../utils/cx.js';
import { Icon } from './Icon.jsx';

/* ---------- Tabs ---------- */

const TabsContext = createContext(null);

/** Controlled (value + onChange) or uncontrolled (defaultValue). Arrow keys, Home and End move between tabs. */
export function Tabs({ value, defaultValue, onChange, children, className }) {
  const baseId = useId();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const select = useCallback(
    (next) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  const ctx = useMemo(() => ({ current, select, baseId }), [current, select, baseId]);
  return (
    <TabsContext.Provider value={ctx}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabList({ children, label, className }) {
  const ref = useRef(null);
  const onKeyDown = (event) => {
    const tabs = [...ref.current.querySelectorAll('[role="tab"]:not([disabled])')];
    const index = tabs.indexOf(document.activeElement);
    if (index === -1) return;
    const keys = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = tabs[(keys[event.key] + tabs.length) % tabs.length];
    next.focus();
    next.click();
  };
  return (
    <div
      ref={ref}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cx('flex gap-1 overflow-x-auto border-b border-line', className)}
    >
      {children}
    </div>
  );
}

export function Tab({ value, children, disabled }) {
  const { current, select, baseId } = useContext(TabsContext);
  const selected = current === value;
  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${value}`}
      aria-selected={selected}
      aria-controls={`${baseId}-panel-${value}`}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      onClick={() => select(value)}
      className={cx(
        '-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50',
        selected ? 'border-brand-600 text-fg' : 'border-transparent text-fg-muted hover:text-fg',
      )}
    >
      {children}
    </button>
  );
}

export function TabPanel({ value, children, className }) {
  const { current, baseId } = useContext(TabsContext);
  if (current !== value) return null;
  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${value}`}
      aria-labelledby={`${baseId}-tab-${value}`}
      tabIndex={0}
      className={cx('pt-5', className)}
    >
      {children}
    </div>
  );
}

/* ---------- Accordion ---------- */

/** items: [{ id, title, content }]. `multiple` lets several stay open. */
export function Accordion({ items, multiple = false, defaultOpen = [], className }) {
  const baseId = useId();
  const [open, setOpen] = useState(() => new Set(defaultOpen));
  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(multiple ? prev : []);
      if (prev.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <div
      className={cx('divide-y divide-line rounded-panel border border-line bg-surface', className)}
    >
      {items.map((item) => {
        const isOpen = open.has(item.id);
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${baseId}-${item.id}`}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-fg hover:bg-surface-muted"
              >
                {item.title}
                <Icon
                  name="chevron-down"
                  size={18}
                  className={cx('text-fg-muted transition-transform', isOpen && 'rotate-180')}
                />
              </button>
            </h3>
            {isOpen && (
              <div
                id={`${baseId}-${item.id}`}
                role="region"
                aria-label={typeof item.title === 'string' ? item.title : undefined}
                className="px-5 pb-4 text-sm text-fg-muted"
              >
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Pagination ---------- */

/** Page numbers to show, with null for gaps. Always returns the same number of slots so the control does not jump. */
export function getPageRange(page, pageCount, siblings = 1) {
  const slots = siblings * 2 + 5;
  if (pageCount <= slots) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const edge = siblings * 2 + 3;
  const span = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (page <= siblings + 3) return [...span(1, edge), null, pageCount];
  if (page >= pageCount - siblings - 2) return [1, null, ...span(pageCount - edge + 1, pageCount)];
  return [1, null, ...span(page - siblings, page + siblings), null, pageCount];
}

export function Pagination({ page, pageCount, onPageChange, siblings = 1, className }) {
  if (pageCount <= 1) return null;
  const item =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-control px-2 text-sm font-medium';
  return (
    <nav aria-label="Pagination" className={cx('flex items-center gap-1', className)}>
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className={cx(item, 'text-fg-muted hover:bg-surface-muted disabled:opacity-40')}
      >
        <Icon name="chevron-left" size={18} />
      </button>
      {getPageRange(page, pageCount, siblings).map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} aria-hidden="true" className={cx(item, 'text-fg-subtle')}>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-label={`Page ${p}`}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onPageChange(p)}
            className={cx(
              item,
              p === page ? 'bg-brand-600 text-white' : 'text-fg hover:bg-surface-muted',
            )}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
        className={cx(item, 'text-fg-muted hover:bg-surface-muted disabled:opacity-40')}
      >
        <Icon name="chevron-right" size={18} />
      </button>
    </nav>
  );
}

/* ---------- Breadcrumbs ---------- */

/** items: [{ label, to? }]. The last item is the current page. */
export function Breadcrumbs({ items, className }) {
  const count = items.length;
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-fg-muted">
        {items.map((item, i) => {
          const last = i === count - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
              {item.to && !last ? (
                <Link to={item.to} className="hover:text-fg hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? 'page' : undefined}
                  className={last ? 'font-medium text-fg' : undefined}
                >
                  {item.label}
                </span>
              )}
              {!last && <Icon name="chevron-right" size={14} className="text-fg-subtle" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
