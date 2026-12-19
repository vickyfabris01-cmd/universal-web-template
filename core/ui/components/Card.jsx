import { cx } from '../utils/cx.js';

export function Card({ as: Tag = 'div', className, children, ...rest }) {
  return (
    <Tag
      className={cx('rounded-panel border border-line bg-surface shadow-panel', className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({ title, description, actions, className }) {
  return (
    <div
      className={cx(
        'flex items-start justify-between gap-4 border-b border-line px-5 py-4',
        className,
      )}
    >
      <div>
        <h3 className="text-base font-semibold text-fg">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-fg-muted">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={cx('px-5 py-4', className)}>{children}</div>;
}

export function CardFooter({ className, children }) {
  return (
    <div
      className={cx(
        'flex items-center justify-end gap-3 border-t border-line px-5 py-3',
        className,
      )}
    >
      {children}
    </div>
  );
}
