import { AccessProvider } from '../routing/index.js';
import { ThemeProvider, ToastProvider } from '../ui/index.js';
import { ErrorBoundary } from './ErrorBoundary.jsx';

/** Global providers. Modules that need one (for example auth) are added here. */
export function AppProviders({ children }) {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AccessProvider>{children}</AccessProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
