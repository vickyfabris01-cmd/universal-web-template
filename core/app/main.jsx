import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import '../ui/styles/index.css';
import { loadEnv } from '../config/index.js';
import { logger } from '../logging/index.js';
import { assertNoClientSecrets } from '../security/index.js';
import { createAppRouter } from '../routing/index.js';
import { AppProviders } from './AppProviders.jsx';
import { RouteErrorPage } from './pages/index.js';
import { routeRegistry } from './routes.jsx';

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

  logger.info('app starting', { env: env.values.VITE_APP_ENV });
  const router = createAppRouter(routeRegistry.all(), { errorElement: <RouteErrorPage /> });
  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  );
}

start();
