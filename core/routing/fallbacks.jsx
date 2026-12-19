import { Link } from 'react-router-dom';

export function Loading({ label = 'Loading' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] items-center justify-center text-fg-muted"
    >
      <span className="mr-3 inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      {label}
    </div>
  );
}

export function Forbidden() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold text-fg">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-fg-muted">Ask an administrator to grant the permission you need.</p>
      <Link
        className="mt-6 inline-block text-brand-700 underline underline-offset-4 dark:text-brand-300"
        to="/"
      >
        Go to the home page
      </Link>
    </div>
  );
}
