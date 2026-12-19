import { Component } from 'react';
import { logger } from '../logging/index.js';
import { getUserMessage, toAppError } from '../services/index.js';

const log = logger.child({ area: 'ui' });

/** Catches render errors so one broken screen does not blank the whole app. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    log.error('render error', { error, componentStack: info?.componentStack });
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback({ error, reset: this.reset });
    return <ErrorMessage error={error} onRetry={this.reset} />;
  }
}

export function ErrorMessage({ error, onRetry }) {
  const showDetails = import.meta.env.DEV;
  return (
    <div role="alert" className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold text-fg">Something went wrong</h1>
      <p className="mt-2 text-fg-muted">{getUserMessage(error)}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 rounded-control border border-line-strong bg-surface px-4 py-2 text-fg hover:bg-surface-muted"
        >
          Try again
        </button>
      )}
      {showDetails && (
        <pre className="mt-6 overflow-auto rounded bg-surface-muted p-3 text-left text-xs text-fg-muted">
          {toAppError(error).message}
        </pre>
      )}
    </div>
  );
}
