import { Link, useRouteError } from 'react-router-dom';
import { LinkButton } from '../../ui/index.js';
import { SeoMeta } from '../../ui/index.js';
import { ErrorMessage } from '../ErrorBoundary.jsx';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <SeoMeta title="Page not found" noindex />
      <h1 className="text-2xl font-semibold text-fg">Page not found</h1>
      <p className="mt-2 text-fg-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <LinkButton to="/" className="mt-6">
        Go to the home page
      </LinkButton>
    </div>
  );
}

/** Route-level error element: shows loader, action and render errors. */
export function RouteErrorPage() {
  const error = useRouteError();
  return (
    <>
      <ErrorMessage error={error} />
      <p className="pb-12 text-center">
        <Link
          to="/"
          className="text-sm text-brand-700 underline underline-offset-4 dark:text-brand-300"
        >
          Back to the home page
        </Link>
      </p>
    </>
  );
}
