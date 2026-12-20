import { AccessProvider } from '../routing/index.js';
import { ThemeProvider, ToastProvider } from '../ui/index.js';
import { ErrorBoundary } from './ErrorBoundary.jsx';
import { ModuleProviders } from './moduleRuntime.jsx';

/**
 * Global providers. Installed modules add theirs (sign-in state, permissions, profile...) inside,
 * in dependency order, so each can use the ones before it.
 */
export function AppProviders({ children, modules = [] }) {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AccessProvider>
            <ModuleProviders modules={modules}>{children}</ModuleProviders>
          </AccessProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
