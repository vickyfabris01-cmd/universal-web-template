import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAccess } from '@core/routing';
import { getUserMessage } from '@core/services';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  PageHeader,
  SeoMeta,
  useToast,
} from '@core/ui';
import { RoleFormDialog } from '../components/RoleFormDialog.jsx';
import { createRolesService } from '../services/rolesService.js';

export function RolesPage({ service }) {
  const roles = useMemo(() => service ?? createRolesService(), [service]);
  const { can } = useAccess();
  const toast = useToast();
  const [state, setState] = useState({ loading: true, rows: [], error: null });
  const [editing, setEditing] = useState(null); // null | 'new' | role
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const canManage = can('roles.manage');

  const load = useCallback(async () => {
    try {
      setState({ loading: false, rows: await roles.listRoles(), error: null });
    } catch (error) {
      setState({ loading: false, rows: [], error: getUserMessage(error) });
    }
  }, [roles]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(values) {
    if (editing === 'new') await roles.createRole(values);
    else await roles.updateRole(editing.id, values);
    toast({ title: editing === 'new' ? 'Role created' : 'Role saved', tone: 'success' });
    setEditing(null);
    await load();
  }

  async function remove() {
    setDeleteBusy(true);
    try {
      await roles.deleteRole(deleting.id);
      toast({ title: 'Role deleted', tone: 'success' });
      setDeleting(null);
      await load();
    } catch (error) {
      toast({
        title: 'Could not delete the role',
        description: getUserMessage(error),
        tone: 'danger',
      });
    } finally {
      setDeleteBusy(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Role',
      sortable: true,
      render: (r) => (
        <span>
          <span className="font-medium">{r.name}</span> {r.isSystem && <Badge>System</Badge>}
          {r.description && <span className="block text-fg-muted">{r.description}</span>}
        </span>
      ),
    },
    { key: 'key', header: 'Key' },
    {
      key: 'count',
      header: 'Permissions',
      align: 'right',
      render: (r) => (r.permissions.includes('*') ? 'All' : r.permissions.length),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      render: (r) =>
        canManage && !r.isSystem ? (
          <span className="inline-flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditing(r)}>
              Edit
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDeleting(r)}>
              Delete
            </Button>
          </span>
        ) : null,
    },
  ];

  return (
    <>
      <SeoMeta title="Roles" noindex />
      <PageHeader
        title="Roles"
        description="Roles decide what people can see and do. System roles cannot be changed."
        actions={canManage && <Button onClick={() => setEditing('new')}>New role</Button>}
      />
      {state.error && (
        <Alert tone="danger" title="Could not load roles" className="mb-4">
          {state.error}
        </Alert>
      )}
      <DataTable
        caption="Roles"
        rows={state.rows}
        columns={columns}
        loading={state.loading}
        emptyTitle="No roles yet"
      />
      {editing && (
        <RoleFormDialog
          open
          role={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={deleteBusy}
        tone="danger"
        title={`Delete ${deleting?.name ?? 'role'}?`}
        description="People who only have this role will lose its permissions. This cannot be undone."
        confirmLabel="Delete role"
      />
    </>
  );
}

export default RolesPage;
