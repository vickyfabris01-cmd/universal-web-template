import { useTheme } from '../theme/ThemeProvider.jsx';
import { Icon } from './Icon.jsx';

/** Switches between light and dark. Hidden when the project turns theme switching off. */
export function ThemeToggle({ className }) {
  const { resolved, toggle, canToggle } = useTheme();
  if (!canToggle) return null;
  const dark = resolved === 'dark';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-control text-fg-muted hover:bg-surface-muted hover:text-fg ${className ?? ''}`}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
