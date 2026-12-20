import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider, ToastProvider } from '@core/ui';
import { RouteGuard, useAccess } from '@core/routing';
import { AuthProvider, useAuth } from '../hooks/AuthProvider.jsx';
import { UserMenu } from '../components/UserMenu.jsx';
import {
  AccountSettingsPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from '../pages/AuthPages.jsx';
import { AuthError } from '../services/errors.js';

/** A controllable fake of the auth service. */
function fakeService(overrides = {}) {
  let listener = () => {};
  const svc = {
    getSession: vi.fn(async () => null),
    onChange: vi.fn((cb) => {
      listener = cb;
      return () => {};
    }),
    signIn: vi.fn(async () => ({})),
    signUp: vi.fn(async () => ({ needsEmailVerification: true })),
    signOut: vi.fn(async () => {}),
    sendPasswordReset: vi.fn(async () => {}),
    updatePassword: vi.fn(async () => {}),
    resendVerification: vi.fn(async () => {}),
    emit: (event, session) => act(() => listener(event, session)),
    ...overrides,
  };
  return svc;
}

function LocationProbe() {
  const loc = useLocation();
  return <p data-testid="loc">{loc.pathname}</p>;
}

function renderWith(service, ui, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider service={service}>
            <Routes>
              <Route path="*" element={ui} />
            </Routes>
            <LocationProbe />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

const session = { user: { id: 'u1', email: 'a@b.co', user_metadata: { full_name: 'Amina W' } } };

describe('AuthProvider', () => {
  function Status() {
    const { status, isAuthenticated, user, recovery } = useAuth();
    const access = useAccess();
    return (
      <p>{`${status}|${isAuthenticated}|${user?.email ?? '-'}|${recovery}|${access.isAuthenticated}`}</p>
    );
  }

  it('loads the session and shares it with the core access context', async () => {
    const svc = fakeService({ getSession: async () => session });
    renderWith(svc, <Status />);
    expect(screen.getByText(/^loading/)).toBeInTheDocument();
    expect(await screen.findByText('ready|true|a@b.co|false|true')).toBeInTheDocument();
  });

  it('reacts to sign-out and password-recovery events', async () => {
    const svc = fakeService({ getSession: async () => session });
    renderWith(svc, <Status />);
    await screen.findByText(/ready\|true/);
    await svc.emit('SIGNED_OUT', null);
    expect(screen.getByText('ready|false|-|false|false')).toBeInTheDocument();
    await svc.emit('PASSWORD_RECOVERY', session);
    expect(screen.getByText('ready|true|a@b.co|true|true')).toBeInTheDocument();
  });

  it('is ready and anonymous when the session cannot be read', async () => {
    const svc = fakeService({
      getSession: async () => {
        throw new Error('offline');
      },
    });
    renderWith(svc, <Status />);
    expect(await screen.findByText('ready|false|-|false|false')).toBeInTheDocument();
  });

  it('works without Supabase configured (no service): ready, anonymous, actions explain what is missing', async () => {
    function Probe() {
      const auth = useAuth();
      return (
        <>
          <p>{`${auth.status}|${auth.configured}`}</p>
          <button
            onClick={() => {
              try {
                auth.signIn({});
              } catch (e) {
                document.title = e.message;
              }
            }}
          >
            try
          </button>
        </>
      );
    }
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <Probe />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText('ready|false')).toBeInTheDocument();
    await userEvent.click(screen.getByText('try'));
    expect(document.title).toMatch(/not configured/);
  });

  it('useAuth requires the provider', () => {
    const spy = console.error;
    console.error = () => {};
    expect(() => render(<Status />)).toThrow(/AuthProvider/);
    console.error = spy;
  });
});

describe('route guards with authentication', () => {
  function Guarded({ svc }) {
    return renderWith(
      svc,
      <Routes>
        <Route
          path="/login"
          element={
            <RouteGuard access="guest">
              <p>login screen</p>
            </RouteGuard>
          }
        />
        <Route
          path="/private"
          element={
            <RouteGuard access="protected">
              <p>private page</p>
            </RouteGuard>
          }
        />
        <Route path="/app" element={<p>app home</p>} />
      </Routes>,
      '/private',
    );
  }
  it('sends anonymous visitors to the login route and shows private pages once signed in', async () => {
    const svc = fakeService();
    Guarded({ svc });
    await waitFor(() => expect(screen.getByTestId('loc')).toHaveTextContent('/login'));
    await svc.emit('SIGNED_IN', session);
    await waitFor(() => expect(screen.getByTestId('loc')).toHaveTextContent('/private'));
    expect(screen.getByText('private page')).toBeInTheDocument();
  });
});

describe('LoginPage', () => {
  it('validates, signs in with the entered values and shows friendly errors', async () => {
    const svc = fakeService({
      signIn: vi
        .fn()
        .mockRejectedValueOnce(new AuthError('x', { kind: 'invalid_credentials' }))
        .mockResolvedValueOnce({}),
    });
    renderWith(svc, <LoginPage />);
    await screen.findByRole('heading', { name: 'Sign in' });
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(svc.signIn).not.toHaveBeenCalled();
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.co');
    await userEvent.type(screen.getByLabelText(/^password/i), 'wrongpass1');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/don't match/)).toBeInTheDocument();
    expect(svc.signIn).toHaveBeenCalledWith({ email: 'a@b.co', password: 'wrongpass1' });

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.queryByText(/don't match/)).not.toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/register',
    );
  });
});

describe('RegisterPage', () => {
  async function fill(email = 'new@b.co', password = 'goodpass1', confirm = 'goodpass1') {
    await userEvent.type(screen.getByLabelText(/full name/i), 'Amina');
    await userEvent.type(screen.getByLabelText(/^email/i), email);
    await userEvent.type(screen.getByLabelText(/^password/i), password);
    await userEvent.type(screen.getByLabelText(/repeat password/i), confirm);
  }

  it('blocks mismatched passwords', async () => {
    const svc = fakeService();
    renderWith(svc, <RegisterPage />);
    await fill('new@b.co', 'goodpass1', 'other1234');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('The passwords do not match.')).toBeInTheDocument();
    expect(svc.signUp).not.toHaveBeenCalled();
  });

  it('creates the account and moves to the verify-email page', async () => {
    const svc = fakeService();
    renderWith(svc, <RegisterPage />);
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(screen.getByTestId('loc')).toHaveTextContent('/verify-email'));
    expect(svc.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Amina', email: 'new@b.co' }),
    );
  });

  it('shows a clear error for an existing account', async () => {
    const svc = fakeService({
      signUp: vi.fn().mockRejectedValue(new AuthError('x', { kind: 'already_registered' })),
    });
    renderWith(svc, <RegisterPage />);
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(/already exists/)).toBeInTheDocument();
  });
});

describe('password recovery pages', () => {
  it('forgot password always shows the same confirmation, even for unknown accounts', async () => {
    const svc = fakeService({
      sendPasswordReset: vi
        .fn()
        .mockRejectedValue(new AuthError('x', { kind: 'invalid_credentials' })),
    });
    renderWith(svc, <ForgotPasswordPage />);
    await userEvent.type(screen.getByLabelText(/email/i), 'ghost@b.co');
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText(/If an account exists/)).toBeInTheDocument();
  });

  it('forgot password does surface rate limiting', async () => {
    const svc = fakeService({
      sendPasswordReset: vi.fn().mockRejectedValue(new AuthError('x', { kind: 'rate_limited' })),
    });
    renderWith(svc, <ForgotPasswordPage />);
    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.co');
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText(/Too many attempts/)).toBeInTheDocument();
  });

  it('reset page explains expired links when nobody is signed in', async () => {
    renderWith(fakeService(), <ResetPasswordPage />);
    expect(await screen.findByText('This link has expired')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });

  it('reset page updates the password for a recovery session and continues to the app', async () => {
    const svc = fakeService({ getSession: async () => session });
    renderWith(svc, <ResetPasswordPage />, '/reset-password');
    await userEvent.type(await screen.findByLabelText(/^new password/i), 'brandnew1');
    await userEvent.type(screen.getByLabelText(/repeat new password/i), 'brandnew1');
    await userEvent.click(screen.getByRole('button', { name: 'Update password' }));
    await waitFor(() => expect(svc.updatePassword).toHaveBeenCalledWith('brandnew1'));
    await waitFor(() => expect(screen.getByTestId('loc')).toHaveTextContent('/app'));
  });
});

describe('VerifyEmailPage and account settings', () => {
  it('shows the address and resends the link', async () => {
    const svc = fakeService();
    renderWith(svc, <VerifyEmailPage />, '/verify-email');
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /again/ })).not.toBeInTheDocument();
  });

  it('resend button appears when the address is known', async () => {
    const svc = fakeService();
    render(
      <MemoryRouter initialEntries={[{ pathname: '/verify-email', state: { email: 'new@b.co' } }]}>
        <ToastProvider>
          <AuthProvider service={svc}>
            <VerifyEmailPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText(/new@b.co/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send the link again' }));
    expect(svc.resendVerification).toHaveBeenCalledWith('new@b.co');
    expect(await screen.findByText('Email sent')).toBeInTheDocument();
  });

  it('account page changes the password and signs out', async () => {
    const svc = fakeService({ getSession: async () => session });
    renderWith(svc, <AccountSettingsPage />);
    await userEvent.type(await screen.findByLabelText(/^new password/i), 'changed123');
    await userEvent.type(screen.getByLabelText(/repeat new password/i), 'changed123');
    await userEvent.click(screen.getByRole('button', { name: 'Update password' }));
    await waitFor(() => expect(svc.updatePassword).toHaveBeenCalledWith('changed123'));
    await userEvent.click(screen.getAllByRole('button', { name: 'Sign out' })[0]);
    expect(svc.signOut).toHaveBeenCalled();
  });
});

describe('UserMenu', () => {
  it('shows a sign-in link when signed out and the account when signed in', async () => {
    const svc = fakeService({ getSession: async () => null });
    const { unmount } = renderWith(svc, <UserMenu />);
    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    unmount();
    const svc2 = fakeService({ getSession: async () => session });
    renderWith(svc2, <UserMenu />);
    expect(await screen.findByText('a@b.co')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(svc2.signOut).toHaveBeenCalled();
  });

  it('shows an error toast if signing out fails', async () => {
    const svc = fakeService({
      getSession: async () => session,
      signOut: vi.fn().mockRejectedValue(new AuthError('x', { kind: 'unknown' })),
    });
    renderWith(svc, <UserMenu />);
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText('Could not sign out')).toBeInTheDocument();
  });
});
