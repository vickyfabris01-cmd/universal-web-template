import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { appConfig } from '@core/config';
import { getUserMessage, validate } from '@core/services';
import {
  Alert,
  AuthLayout,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  FormField,
  Input,
  SeoMeta,
  useToast,
} from '@core/ui';
import { authConfig } from '../config.js';
import { useAuth } from '../hooks/AuthProvider.jsx';
import {
  forgotPasswordSchema,
  newPasswordSchema,
  signInSchema,
  signUpSchema,
} from '../validation/schemas.js';

const linkClass =
  'font-medium text-brand-700 underline-offset-4 hover:underline dark:text-brand-300';

/** Shared form state: values, field errors, a form-level error, and a busy flag. */
function useAuthForm(initial, schema, submit) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (field) => (event) => setValues((v) => ({ ...v, [field]: event.target.value }));

  async function onSubmit(event) {
    event.preventDefault();
    const result = validate(values, schema);
    setErrors(result.errors);
    setFormError(null);
    if (!result.valid) return;
    setBusy(true);
    try {
      await submit(values);
    } catch (error) {
      setFormError(getUserMessage(error));
    } finally {
      setBusy(false);
    }
  }
  const reset = () => setValues(initial);
  return { values, errors, set, formError, busy, onSubmit, reset };
}

function NotConfigured() {
  const { configured } = useAuth();
  if (configured) return null;
  return (
    <Alert tone="warning" title="Sign-in is not set up yet" className="mb-5">
      Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file, then restart the dev
      server.
    </Alert>
  );
}

export function LoginPage() {
  const { signIn, configured } = useAuth();
  const form = useAuthForm({ email: '', password: '' }, signInSchema, async (v) => {
    await signIn(v);
    // The route guard sends signed-in users on to the page they asked for.
  });
  return (
    <AuthLayout
      title="Sign in"
      subtitle={`Welcome back to ${appConfig.name}.`}
      footer={
        authConfig.allowRegistration && (
          <>
            New here?{' '}
            <Link to="/register" className={linkClass}>
              Create an account
            </Link>
          </>
        )
      }
    >
      <SeoMeta title="Sign in" noindex />
      <NotConfigured />
      <form onSubmit={form.onSubmit} noValidate className="space-y-5">
        {form.formError && (
          <Alert tone="danger" title="Could not sign in">
            {form.formError}
          </Alert>
        )}
        <FormField label="Email" error={form.errors.email} required>
          <Input
            type="email"
            autoComplete="email"
            value={form.values.email}
            onChange={form.set('email')}
          />
        </FormField>
        <FormField label="Password" error={form.errors.password} required>
          <Input
            type="password"
            autoComplete="current-password"
            value={form.values.password}
            onChange={form.set('password')}
          />
        </FormField>
        <div className="text-right text-sm">
          <Link to="/forgot-password" className={linkClass}>
            Forgot your password?
          </Link>
        </div>
        <Button type="submit" className="w-full" loading={form.busy} disabled={!configured}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { signUp, configured } = useAuth();
  const navigate = useNavigate();
  const form = useAuthForm(
    { fullName: '', email: '', password: '', confirm: '' },
    signUpSchema,
    async (v) => {
      const result = await signUp(v);
      if (result.needsEmailVerification)
        navigate('/verify-email', { state: { email: v.email.trim() }, replace: true });
    },
  );

  if (!authConfig.allowRegistration) {
    return (
      <AuthLayout
        title="Registration is closed"
        subtitle="New accounts are created by invitation only."
      >
        <SeoMeta title="Register" noindex />
        <Link to="/login" className={linkClass}>
          Back to sign in
        </Link>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      title="Create your account"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className={linkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <SeoMeta title="Create an account" noindex />
      <NotConfigured />
      <form onSubmit={form.onSubmit} noValidate className="space-y-5">
        {form.formError && (
          <Alert tone="danger" title="Could not create your account">
            {form.formError}
          </Alert>
        )}
        <FormField label="Full name" error={form.errors.fullName} required>
          <Input autoComplete="name" value={form.values.fullName} onChange={form.set('fullName')} />
        </FormField>
        <FormField label="Email" error={form.errors.email} required>
          <Input
            type="email"
            autoComplete="email"
            value={form.values.email}
            onChange={form.set('email')}
          />
        </FormField>
        <FormField
          label="Password"
          hint={`At least ${authConfig.minPasswordLength} characters, with a letter and a number.`}
          error={form.errors.password}
          required
        >
          <Input
            type="password"
            autoComplete="new-password"
            value={form.values.password}
            onChange={form.set('password')}
          />
        </FormField>
        <FormField label="Repeat password" error={form.errors.confirm} required>
          <Input
            type="password"
            autoComplete="new-password"
            value={form.values.confirm}
            onChange={form.set('confirm')}
          />
        </FormField>
        <Button type="submit" className="w-full" loading={form.busy} disabled={!configured}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { sendPasswordReset, configured } = useAuth();
  const [sent, setSent] = useState(false);
  const form = useAuthForm({ email: '' }, forgotPasswordSchema, async (v) => {
    try {
      await sendPasswordReset(v.email);
    } catch (error) {
      // Do not reveal whether an address has an account; only surface problems we can act on.
      if (error?.kind === 'rate_limited' || !error?.kind) throw error;
    }
    setSent(true);
  });
  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email and we will send you a link to choose a new password."
      footer={
        <Link to="/login" className={linkClass}>
          Back to sign in
        </Link>
      }
    >
      <SeoMeta title="Reset password" noindex />
      <NotConfigured />
      {sent ? (
        <Alert tone="success" title="Check your inbox">
          If an account exists for that email, a reset link is on its way. It can take a few
          minutes.
        </Alert>
      ) : (
        <form onSubmit={form.onSubmit} noValidate className="space-y-5">
          {form.formError && (
            <Alert tone="danger" title="Could not send the link">
              {form.formError}
            </Alert>
          )}
          <FormField label="Email" error={form.errors.email} required>
            <Input
              type="email"
              autoComplete="email"
              value={form.values.email}
              onChange={form.set('email')}
            />
          </FormField>
          <Button type="submit" className="w-full" loading={form.busy} disabled={!configured}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const { updatePassword, isAuthenticated, status } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const form = useAuthForm({ password: '', confirm: '' }, newPasswordSchema, async (v) => {
    await updatePassword(v.password);
    toast({ title: 'Password updated', tone: 'success' });
    navigate(appConfig.routing.afterLoginPath, { replace: true });
  });

  if (status === 'ready' && !isAuthenticated) {
    return (
      <AuthLayout
        title="This link has expired"
        subtitle="Reset links can only be used once and expire after a short time."
      >
        <SeoMeta title="Reset password" noindex />
        <Link to="/forgot-password" className={linkClass}>
          Request a new link
        </Link>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Choose a new password">
      <SeoMeta title="Choose a new password" noindex />
      <form onSubmit={form.onSubmit} noValidate className="space-y-5">
        {form.formError && (
          <Alert tone="danger" title="Could not update your password">
            {form.formError}
          </Alert>
        )}
        <FormField
          label="New password"
          hint={`At least ${authConfig.minPasswordLength} characters, with a letter and a number.`}
          error={form.errors.password}
          required
        >
          <Input
            type="password"
            autoComplete="new-password"
            value={form.values.password}
            onChange={form.set('password')}
          />
        </FormField>
        <FormField label="Repeat new password" error={form.errors.confirm} required>
          <Input
            type="password"
            autoComplete="new-password"
            value={form.values.confirm}
            onChange={form.set('confirm')}
          />
        </FormField>
        <Button type="submit" className="w-full" loading={form.busy}>
          Update password
        </Button>
      </form>
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const { resendVerification, configured } = useAuth();
  const { state } = useLocation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const email = state?.email;

  async function resend() {
    setBusy(true);
    try {
      await resendVerification(email);
      toast({
        title: 'Email sent',
        description: `We sent another link to ${email}.`,
        tone: 'success',
      });
    } catch (error) {
      toast({ title: 'Could not resend', description: getUserMessage(error), tone: 'danger' });
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout
      title="Check your email"
      subtitle={
        email ? `We sent a confirmation link to ${email}.` : 'We sent you a confirmation link.'
      }
      footer={
        <Link to="/login" className={linkClass}>
          Back to sign in
        </Link>
      }
    >
      <SeoMeta title="Confirm your email" noindex />
      <p className="text-sm text-fg-muted">
        Open the link in that email to finish creating your account. Look in your spam folder if it
        does not arrive within a few minutes.
      </p>
      {email && configured && (
        <Button variant="secondary" className="mt-5 w-full" onClick={resend} loading={busy}>
          Send the link again
        </Button>
      )}
    </AuthLayout>
  );
}

/** Settings > Account: change password and sign out everywhere on this device. */
export function AccountSettingsPage() {
  const { updatePassword, signOut, user } = useAuth();
  const toast = useToast();
  const form = useAuthForm({ password: '', confirm: '' }, newPasswordSchema, async (v) => {
    await updatePassword(v.password);
    toast({ title: 'Password updated', tone: 'success' });
    form.reset?.();
  });
  return (
    <>
      <SeoMeta title="Account" noindex />
      <Card>
        <CardHeader
          title="Password"
          description={user?.email ? `Signed in as ${user.email}.` : undefined}
        />
        <form onSubmit={form.onSubmit} noValidate>
          <CardBody className="grid gap-5 sm:grid-cols-2">
            {form.formError && (
              <Alert tone="danger" title="Could not update your password" className="sm:col-span-2">
                {form.formError}
              </Alert>
            )}
            <FormField label="New password" error={form.errors.password} required>
              <Input
                type="password"
                autoComplete="new-password"
                value={form.values.password}
                onChange={form.set('password')}
              />
            </FormField>
            <FormField label="Repeat new password" error={form.errors.confirm} required>
              <Input
                type="password"
                autoComplete="new-password"
                value={form.values.confirm}
                onChange={form.set('confirm')}
              />
            </FormField>
          </CardBody>
          <CardFooter>
            <Button type="submit" loading={form.busy}>
              Update password
            </Button>
          </CardFooter>
        </form>
      </Card>
      <Card>
        <CardHeader title="Sign out" description="End your session on this device." />
        <CardFooter className="border-t-0">
          <Button variant="secondary" onClick={() => signOut()}>
            Sign out
          </Button>
        </CardFooter>
      </Card>
    </>
  );
}
