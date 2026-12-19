import { createRouteRegistry } from '../routing/index.js';
import { HomePage, NotFoundPage, RootLayout } from './pages.jsx';

/** The registry the core and every module add their routes to. */
export const routeRegistry = createRouteRegistry();

routeRegistry.add('core', [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage />, title: 'Home' },
      { path: '*', element: <NotFoundPage />, title: 'Page not found' },
    ],
  },
]);
