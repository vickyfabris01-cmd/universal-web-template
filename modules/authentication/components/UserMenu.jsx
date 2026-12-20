import { Link } from 'react-router-dom';
import { appConfig } from '@core/config';
import { Avatar, Button } from '@core/ui';
import { useToast } from '@core/ui';
import { getUserMessage } from '@core/services';
import { useAuth } from '../hooks/AuthProvider.jsx';

/** Header control: who is signed in and a Sign out button. Registered in the "headerActions" slot. */
export function UserMenu() {
  const { user, isAuthenticated, configured, signOut } = useAuth();
  const toast = useToast();
  if (!configured) return null;
  if (!isAuthenticated) {
    return (
      <Link
        to={appConfig.routing.loginPath}
        className="text-sm font-medium text-brand-700 hover:underline dark:text-brand-300"
      >
        Sign in
      </Link>
    );
  }
  const name = user.user_metadata?.full_name || user.email;
  return (
    <div className="flex items-center gap-3">
      <span className="hidden items-center gap-2 text-sm text-fg-muted sm:flex">
        <Avatar name={name} src={user.user_metadata?.avatar_url} size={28} />
        <span className="max-w-[10rem] truncate">{user.email}</span>
      </span>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          signOut().catch((e) =>
            toast({ title: 'Could not sign out', description: getUserMessage(e), tone: 'danger' }),
          )
        }
      >
        Sign out
      </Button>
    </div>
  );
}
