import { Link } from 'react-router-dom';

export function Loading({ label = 'Loading' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] items-center justify-center text-gray-600"
    >
      <span className="mr-3 inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      {label}
    </div>
  );
}

export function Forbidden() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-gray-600">Ask an administrator to grant the permission you need.</p>
      <Link className="mt-6 inline-block underline" to="/">
        Go to the home page
      </Link>
    </div>
  );
}
