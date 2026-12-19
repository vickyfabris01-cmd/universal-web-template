import { AccessProvider } from '../routing/index.js';
import { ErrorBoundary } from './ErrorBoundary.jsx';

/** Global providers. Modules that need one (auth, toasts, theme) are added here. */
export function AppProviders({ children }) {
  return (
    <ErrorBoundary>
      <AccessProvider>{children}</AccessProvider>
    </ErrorBoundary>
  );
}
