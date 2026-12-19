import { Children, cloneElement, forwardRef, isValidElement, useId } from 'react';
import { cx } from '../utils/cx.js';
import { Icon } from './Icon.jsx';

export const controlClasses =
  'block w-full rounded-control border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-danger';

/**
 * Label, hint and error wrapper. Passes id, aria-describedby, aria-invalid and required to its
 * single child control so screen readers announce them.
 */
export function FormField({ label, hint, error, required, id, className, children }) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const describedBy =
    [hint && `${fieldId}-hint`, error && `${fieldId}-error`].filter(Boolean).join(' ') || undefined;
  const child = Children.count(children) === 1 && isValidElement(children) ? children : null;
  const control = child
    ? cloneElement(child, {
        id: fieldId,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        required: required || undefined,
      })
    : children;

  return (
    <div className={cx('space-y-1.5', className)}>
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-medium text-fg">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-danger">
              *
            </span>
          )}
        </label>
      )}
      {control}
      {hint && !error && (
        <p id={`${fieldId}-hint`} className="text-sm text-fg-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, type = 'text', ...rest }, ref) {
  return (
    <input ref={ref} type={type} className={cx(controlClasses, 'h-10', className)} {...rest} />
  );
});

export const Textarea = forwardRef(function Textarea({ className, rows = 4, ...rest }, ref) {
  return (
    <textarea ref={ref} rows={rows} className={cx(controlClasses, 'py-2', className)} {...rest} />
  );
});

/** Native select. Pass `options` ([{ value, label }]) or <option> children. */
export const Select = forwardRef(function Select(
  { className, options, placeholder, children, ...rest },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cx(controlClasses, 'h-10 appearance-none pr-9', className)}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled={rest.required}>
            {placeholder}
          </option>
        )}
        {options?.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
        {children}
      </select>
      <Icon
        name="chevron-down"
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg-muted"
      />
    </div>
  );
});

export const Checkbox = forwardRef(function Checkbox(
  { label, description, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className={cx('flex items-start gap-3', className)}>
      <input
        ref={ref}
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 rounded border-line-strong accent-brand-600"
        {...rest}
      />
      <label htmlFor={inputId} className="text-sm">
        <span className="font-medium text-fg">{label}</span>
        {description && <span className="block text-fg-muted">{description}</span>}
      </label>
    </div>
  );
});

/** Options: [{ value, label, description?, disabled? }]. */
export function RadioGroup({ legend, name, value, onChange, options, className }) {
  const autoName = useId();
  const groupName = name ?? autoName;
  return (
    <fieldset className={cx('space-y-2', className)}>
      {legend && <legend className="mb-1 text-sm font-medium text-fg">{legend}</legend>}
      {options.map((o) => {
        const id = `${groupName}-${o.value}`;
        return (
          <div key={o.value} className="flex items-start gap-3">
            <input
              id={id}
              type="radio"
              name={groupName}
              value={o.value}
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => onChange?.(o.value)}
              className="mt-0.5 h-4 w-4 accent-brand-600"
            />
            <label htmlFor={id} className="text-sm">
              <span className="font-medium text-fg">{o.label}</span>
              {o.description && <span className="block text-fg-muted">{o.description}</span>}
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}

/** On/off toggle for settings that apply immediately. */
export function Switch({ checked, onChange, label, disabled, className, id }) {
  const autoId = useId();
  const switchId = id ?? autoId;
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${switchId}-label`}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cx(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
          checked ? 'bg-brand-600' : 'bg-line-strong',
        )}
      >
        <span
          className={cx(
            'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5',
          )}
        />
      </button>
      <span id={`${switchId}-label`} className="text-sm font-medium text-fg">
        {label}
      </span>
    </div>
  );
}
