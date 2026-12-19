import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { useState } from 'react';
import { ErrorBoundary, getHealth, routeRegistry, AppProviders } from '@core/app';
import { RouteErrorPage } from '@core/app/pages.jsx';
import { toRouteObject } from '@core/routing';

function Bomb() {
  throw new Error('kaboom');
}

describe('ErrorBoundary', () => {
  it('shows a friendly message instead of a blank page and can recover', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Harness() {
      const [broken, setBroken] = useState(true);
      return (
        <ErrorBoundary
          fallback={({ reset }) => (
            <button
              onClick={() => {
                setBroken(false);
                reset();
              }}
            >
              retry
            </button>
          )}
        >
          {broken ? <Bomb /> : <p>recovered</p>}
        </ErrorBoundary>
      );
    }
    render(<Harness />);
    await userEvent.click(screen.getByText('retry'));
    expect(screen.getByText('recovered')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('renders the default error message', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
    spy.mockRestore();
  });
});

describe('app routes', () => {
  const renderAt = (path) => {
    const router = createMemoryRouter(
      routeRegistry.all().map((r) => toRouteObject(r, { errorElement: <RouteErrorPage /> })),
      { initialEntries: [path] },
    );
    return render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    );
  };

  it('renders the home page', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('renders a not-found page for unknown URLs', () => {
    renderAt('/nope/nothing');
    expect(screen.getByText(/page not found/i)).toBeInTheDocument();
  });
});

describe('health', () => {
  it('reports ok with the core version', () => {
    const h = getHealth();
    expect(h.status).toBe('ok');
    expect(h.core).toMatch(/^\d+\.\d+\.\d+$/);
    expect(h.env).toBe('test');
  });
});
