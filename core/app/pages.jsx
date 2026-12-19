import { Link, Outlet, useRouteError } from 'react-router-dom';
import { appConfig } from '../config/index.js';
import { ErrorMessage } from './ErrorBoundary.jsx';

export function RootLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b px-6 py-4 font-semibold">
        <Link to="/">{appConfig.name}</Link>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

export function HomePage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold">{appConfig.name}</h1>
      <p className="mt-3 text-gray-600">{appConfig.description}</p>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-gray-600">
        The page you are looking for does not exist or has moved.
      </p>
      <Link className="mt-6 inline-block underline" to="/">
        Go to the home page
      </Link>
    </div>
  );
}

/** Route-level error element: shows loader, action and render errors. */
export function RouteErrorPage() {
  const error = useRouteError();
  return <ErrorMessage error={error} />;
}
