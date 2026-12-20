import { useEffect, useMemo, useState } from 'react';
import { useAccess } from '@core/routing';
import { getUserMessage } from '@core/services';
import { Alert, Button, Checkbox, Modal, Skeleton, useToast } from '@core/ui';
import { createRolesService } from '../services/rolesService.js';

/**
 * Dialog that shows every role and lets an authorised person give or take them for one user.
 * Exported for other modules (User Management uses it). `user` needs `id` and a display name.
 */
export function UserRolesDialog({ open, user, onClose, onChanged, service }) {
  const roles = useMemo(() => service ?? createRolesService(), [service]);
  const { user: me, can } = useAccess();
  const toast = useToast();
  const [state, setState] = useState({ loading: true, all: [], held: new Set(), error: null });
  const [busyId, setBusyId] = useState(null);
  const canAssign = can('roles.assign');

  useEffect(() => {
    if (!open || !user) return undefined;
    let active = true;
    setState({ loading: true, all: [], held: new Set(), error: null });
    Promise.all([roles.listRoles(), roles.listUserRoleIds(user.id)])
      .then(
        ([all, held]) =>
          active && setState({ loading: false, all, held: new Set(held), error: null }),
      )
      .catch(
        (error) =>
          active &&
          setState({ loading: false, all: [], held: new Set(), error: getUserMessage(error) }),
      );
    return () => {
      active = false;
    };
  }, [open, user, roles]);

  async function toggle(role) {
    const has = state.held.has(role.id);
    setBusyId(role.id);
    try {
      if (has) await roles.removeRole(user.id, role.id);
      else await roles.assignRole(user.id, role.id, me?.id);
      setState((s) => {
        const held = new Set(s.held);
        if (has) held.delete(role.id);
        else held.add(role.id);
        return { ...s, held };
      });
      onChanged?.();
    } catch (error) {
      toast({
        title: has ? 'Could not remove the role' : 'Could not assign the role',
        description: getUserMessage(error),
        tone: 'danger',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Roles for ${user?.name ?? 'user'}`}
      description="Changes apply immediately."
      footer={<Button onClick={onClose}>Done</Button>}
    >
      {state.error && <Alert tone="danger">{state.error}</Alert>}
      {state.loading && (
        <div className="space-y-3">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      )}
      {!state.loading && !canAssign && (
        <Alert tone="info">
          You can see these roles but you do not have permission to change them.
        </Alert>
      )}
      <div className="mt-2 space-y-4">
        {state.all.map((role) => (
          <Checkbox
            key={role.id}
            label={role.name}
            description={role.description ?? undefined}
            checked={state.held.has(role.id)}
            disabled={!canAssign || busyId === role.id}
            onChange={() => toggle(role)}
          />
        ))}
      </div>
    </Modal>
  );
}
