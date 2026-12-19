import { useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../utils/cx.js';
import { useDebouncedValue } from '../utils/hooks.js';
import { EmptyState, Skeleton } from './feedback.jsx';
import { Icon } from './Icon.jsx';
import { Input } from './forms.jsx';

/** Scrolls horizontally on small screens instead of breaking the page. */
export function Table({ children, className }) {
  return (
    <div className="overflow-x-auto">
      <table className={cx('w-full border-collapse text-left text-sm', className)}>
        {children}
      </table>
    </div>
  );
}

const align = { left: 'text-left', right: 'text-right', center: 'text-center' };

function compare(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * columns: [{ key, header, render?(row), sortable?, align?, className? }]
 * Sorting is local unless you pass `sort` + `onSortChange` (server-side sorting).
 */
export function DataTable({
  columns,
  rows,
  rowKey = 'id',
  loading = false,
  caption,
  emptyTitle = 'Nothing to show yet',
  emptyDescription,
  emptyAction,
  sort: controlledSort,
  onSortChange,
  onRowClick,
  className,
}) {
  const [localSort, setLocalSort] = useState(null);
  const sort = controlledSort ?? localSort;

  const sorted = useMemo(() => {
    if (!sort || controlledSort) return rows;
    const factor = sort.direction === 'desc' ? -1 : 1;
    return [...rows].sort((a, b) => factor * compare(a[sort.key], b[sort.key]));
  }, [rows, sort, controlledSort]);

  const toggleSort = (key) => {
    const direction = sort?.key === key && sort.direction === 'asc' ? 'desc' : 'asc';
    const next = { key, direction };
    if (onSortChange) onSortChange(next);
    else setLocalSort(next);
  };

  return (
    <div className={cx('overflow-hidden rounded-panel border border-line bg-surface', className)}>
      <Table>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-surface-muted text-fg-muted">
          <tr>
            {columns.map((col) => {
              const active = sort?.key === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={
                    active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined
                  }
                  className={cx(
                    'whitespace-nowrap px-4 py-3 font-medium',
                    align[col.align ?? 'left'],
                    col.className,
                  )}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-fg"
                    >
                      {col.header}
                      <Icon
                        name={
                          active
                            ? sort.direction === 'asc'
                              ? 'arrowUp'
                              : 'arrowDown'
                            : 'chevron-down'
                        }
                        size={14}
                        className={active ? 'text-fg' : 'text-fg-subtle'}
                      />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {loading &&
            Array.from({ length: 5 }, (_, i) => (
              <tr key={`sk-${i}`} data-testid="skeleton-row">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3">
                    <Skeleton className="h-4 w-3/4" />
                  </td>
                ))}
              </tr>
            ))}
          {!loading &&
            sorted.map((row) => (
              <tr
                key={row[rowKey]}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cx(onRowClick && 'cursor-pointer hover:bg-surface-muted')}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cx('px-4 py-3 text-fg', align[col.align ?? 'left'], col.className)}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </Table>
      {!loading && rows.length === 0 && (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      )}
    </div>
  );
}

/** Text search that calls onSearch(value) once typing pauses. */
export function SearchInput({
  onSearch,
  defaultValue = '',
  debounceMs = 300,
  placeholder = 'Search',
  label = 'Search',
  className,
}) {
  const [value, setValue] = useState(defaultValue);
  const debounced = useDebouncedValue(value, debounceMs);
  const first = useRef(true);
  const callback = useRef(onSearch);
  callback.current = onSearch;

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    callback.current?.(debounced.trim());
  }, [debounced]);

  return (
    <div className={cx('relative', className)}>
      <Icon
        name="search"
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="pl-9"
      />
    </div>
  );
}

/** Lays out a search box, filters and actions in one row. */
export function FilterBar({ children, className }) {
  return <div className={cx('flex flex-wrap items-center gap-3', className)}>{children}</div>;
}

export function Avatar({ name = '', src, size = 40, className }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  const style = { width: size, height: size, fontSize: size * 0.38 };
  return src ? (
    <img
      src={src}
      alt={name}
      style={style}
      className={cx('rounded-full object-cover', className)}
    />
  ) : (
    <span
      role="img"
      aria-label={name || 'User'}
      style={style}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800 dark:bg-brand-900 dark:text-brand-100',
        className,
      )}
    >
      {initials || '?'}
    </span>
  );
}
