import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '../ui/styles/index.css';
import { loadEnv } from '../config/index.js';
import { logger } from '../logging/index.js';
import { assertNoClientSecrets } from '../security/index.js';
import { createAppRouter } from '../routing/index.js';
import { AppProviders } from './AppProviders.jsx';
import { installedModules } from './installedModules.js';
import { hasModule, registerModules } from './moduleRuntime.jsx';
import { RouteErrorPage } from './pages/index.js';
import { registerCoreRoutes, routeRegistry, shouldProtectApp } from './routes.jsx';

const rootElement = document.getElementById('root');

/** Shows configuration problems clearly instead of a blank page. */
function renderConfigProblems(messages) {
  rootElement.innerHTML = '';
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  box.style.cssText =
    'font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem';
  const title = document.createElement('h1');
  title.textContent = 'Configuration problem';
  const list = document.createElement('ul');
  for (const message of messages) {
    const item = document.createElement('li');
    item.textContent = message;
    list.append(item);
  }
  box.append(title, list);
  rootElement.append(box);
}

function start() {
  const env = loadEnv();
  if (!env.ok) {
    renderConfigProblems(env.errors.map((e) => e.message));
    return;
  }
  try {
    assertNoClientSecrets(import.meta.env);
  } catch (error) {
    renderConfigProblems([error.message]);
    return;
  }

  let modules;
  try {
    modules = registerModules(installedModules, { routeRegistry });
  } catch (error) {
    renderConfigProblems([error.message]);
    return;
  }
  registerCoreRoutes({
    protectApp: shouldProtectApp({
      authInstalled: hasModule(modules, 'authentication'),
      supabaseConfigured: Boolean(env.values.VITE_SUPABASE_URL),
      isProduction: env.values.VITE_APP_ENV === 'production',
    }),
  });
  for (const orphan of routeRegistry.orphans())
    logger.warn('a module route has no host route to mount under', {
      path: orphan.path,
      mount: orphan.mount,
    });

  logger.info('app starting', {
    env: env.values.VITE_APP_ENV,
    modules: modules.map((m) => `${m.name}@${m.version}`),
  });
  const router = createAppRouter(routeRegistry.all(), { errorElement: <RouteErrorPage /> });
  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders modules={modules}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
}

start();
