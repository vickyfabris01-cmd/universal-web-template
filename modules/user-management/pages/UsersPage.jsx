import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAccess } from '@core/routing';
import { getUserMessage } from '@core/services';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  FilterBar,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SeoMeta,
  useToast,
} from '@core/ui';
import { UserRolesDialog, createRolesService } from '@modules/roles-permissions';
import { createProfileService } from '../services/profileService.js';

const PAGE_SIZE = 10;
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

/** Administrator user list: search, filter by status, roles, suspend and reactivate. */
export function UsersPage({ service, rolesService }) {
  const profiles = useMemo(() => service ?? createProfileService(), [service]);
  const roles = useMemo(() => rolesService ?? createRolesService(), [rolesService]);
  const { user: me, can } = useAccess();
  const toast = useToast();
  const [query, setQuery] = useState({ search: '', status: '', page: 1 });
  const [state, setState] = useState({
    loading: true,
    rows: [],
    total: 0,
    roleMap: {},
    error: null,
  });
  const [roleUser, setRoleUser] = useState(null);
  const [statusChange, setStatusChange] = useState(null); // { user, next }
  const [busy, setBusy] = useState(false);
  const canManage = can('users.manage');
  const canAssign = can('roles.assign');

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const { rows, total } = await profiles.listUsers({ ...query, pageSize: PAGE_SIZE });
      let roleMap = {};
      if (can('roles.read')) {
        try {
          roleMap = await roles.listRolesForUsers(rows.map((r) => r.id));
        } catch {
          /* roles are a nicety here; the list still works without them */
        }
      }
      setState({ loading: false, rows, total, roleMap, error: null });
    } catch (error) {
      setState({ loading: false, rows: [], total: 0, roleMap: {}, error: getUserMessage(error) });
    }
  }, [profiles, roles, query, can]);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmStatus() {
    setBusy(true);
    try {
      await profiles.setStatus(statusChange.user.id, statusChange.next);
      toast({
        title: statusChange.next === 'suspended' ? 'Account suspended' : 'Account reactivated',
        tone: 'success',
      });
      setStatusChange(null);
      await load();
    } catch (error) {
      toast({
        title: 'Could not change the account',
        description: getUserMessage(error),
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    {
      key: 'fullName',
      header: 'User',
      render: (u) => (
        <span className="flex items-center gap-3">
          <Avatar name={u.fullName || u.email || ''} src={u.avatarUrl} size={32} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{u.fullName || 'No name'}</span>
            <span className="block truncate text-fg-muted">{u.email}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'roles',
      header: 'Roles',
      render: (u) => (
        <span className="flex flex-wrap gap-1.5">
          {(state.roleMap[u.id] ?? []).map((r) => (
            <Badge key={r.id} tone="brand">
              {r.name}
            </Badge>
          ))}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <Badge tone={u.status === 'active' ? 'success' : 'danger'}>
          {u.status === 'active' ? 'Active' : 'Suspended'}
        </Badge>
      ),
    },
    { key: 'createdAt', header: 'Joined', render: (u) => dateFormat.format(new Date(u.createdAt)) },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (u) => (
        <span className="inline-flex gap-2">
          {canAssign && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setRoleUser({ id: u.id, name: u.fullName || u.email })}
            >
              Roles
            </Button>
          )}
          {canManage && u.id !== me?.id && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                setStatusChange({ user: u, next: u.status === 'active' ? 'suspended' : 'active' })
              }
            >
              {u.status === 'active' ? 'Suspend' : 'Reactivate'}
            </Button>
          )}
        </span>
      ),
    },
  ];

  const pageCount = Math.max(1, Math.ceil(state.total / PAGE_SIZE));
  const next = statusChange?.next;
  const target = statusChange?.user;

  return (
    <>
      <SeoMeta title="Users" noindex />
      <PageHeader
        title="Users"
        description="Everyone who has an account. Suspended people cannot sign in."
      />
      <FilterBar className="mb-4">
        <SearchInput
          className="w-full sm:w-72"
          placeholder="Search name or email"
          label="Search users"
          onSearch={(search) => setQuery((q) => ({ ...q, search, page: 1 }))}
        />
        <Select
          aria-label="Filter by status"
          className="w-44"
          value={query.status}
          onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'active', label: 'Active' },
            { value: 'suspended', label: 'Suspended' },
          ]}
        />
      </FilterBar>
      {state.error && (
        <Alert tone="danger" title="Could not load users" className="mb-4">
          {state.error}
        </Alert>
      )}
      <DataTable
        caption="Users"
        rows={state.rows}
        columns={columns}
        loading={state.loading}
        emptyTitle={query.search || query.status ? 'No one matches those filters' : 'No users yet'}
        emptyDescription={
          query.search || query.status ? 'Try a different search or clear the filters.' : undefined
        }
      />
      <div className="mt-4 flex items-center justify-between text-sm text-fg-muted">
        <span>
          {state.total} {state.total === 1 ? 'user' : 'users'}
        </span>
        <Pagination
          page={query.page}
          pageCount={pageCount}
          onPageChange={(page) => setQuery((q) => ({ ...q, page }))}
        />
      </div>
      {roleUser && (
        <UserRolesDialog
          open
          user={roleUser}
          onClose={() => setRoleUser(null)}
          onChanged={load}
          service={rolesService}
        />
      )}
      <ConfirmDialog
        open={Boolean(statusChange)}
        onClose={() => setStatusChange(null)}
        onConfirm={confirmStatus}
        loading={busy}
        tone={next === 'suspended' ? 'danger' : 'primary'}
        title={
          next === 'suspended'
            ? `Suspend ${target?.fullName || target?.email}?`
            : `Reactivate ${target?.fullName || target?.email}?`
        }
        description={
          next === 'suspended'
            ? 'They will be signed out and cannot sign in until you reactivate the account.'
            : 'They will be able to sign in again.'
        }
        confirmLabel={next === 'suspended' ? 'Suspend account' : 'Reactivate account'}
      />
    </>
  );
}

export default UsersPage;
