import { Card } from '../components/Card.jsx';
import { Icon } from '../components/Icon.jsx';
import { cx } from '../utils/cx.js';

/** One headline number. `change` like "+12%" with trend "up" | "down" | "flat". */
export function StatCard({ label, value, change, trend = 'flat', hint, icon, className }) {
  const trendColor = { up: 'text-success', down: 'text-danger', flat: 'text-fg-muted' }[trend];
  return (
    <Card className={cx('p-5', className)}>
      <div className="flex items-start justify-between">
        <p className="text-sm text-fg-muted">{label}</p>
        {icon && <Icon name={icon} className="text-fg-subtle" />}
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-fg">{value}</p>
      {(change || hint) && (
        <p className="mt-2 text-sm">
          {change && (
            <span className={cx('font-medium', trendColor)}>
              {trend === 'up' && <span className="sr-only">Up </span>}
              {trend === 'down' && <span className="sr-only">Down </span>}
              {change}
            </span>
          )}
          {hint && <span className="text-fg-muted"> {hint}</span>}
        </p>
      )}
    </Card>
  );
}

/** Recent events. items: [{ id, title, description?, time, icon? }] */
export function ActivityList({ items, className }) {
  return (
    <ol className={cx('divide-y divide-line', className)}>
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 py-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-fg-muted">
            <Icon name={item.icon ?? 'bell'} size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-fg">{item.title}</p>
            {item.description && <p className="text-sm text-fg-muted">{item.description}</p>}
          </div>
          <time className="shrink-0 text-xs text-fg-subtle" dateTime={item.dateTime}>
            {item.time}
          </time>
        </li>
      ))}
    </ol>
  );
}
