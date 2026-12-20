import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { permissionRegistry } from '@core/app/moduleRuntime.jsx';
import { AccessProvider, RouteGuard, useAccess } from '@core/routing';
import { AppError } from '@core/services';
import { ThemeProvider, ToastProvider } from '@core/ui';
import { RolesProvider } from '../hooks/RolesProvider.jsx';
import { RolesPage } from '../pages/RolesPage.jsx';
import { RoleFormDialog, keyFromName } from '../components/RoleFormDialog.jsx';
import { UserRolesDialog } from '../components/UserRolesDialog.jsx';

const shell = (
  ui,
  access = { isAuthenticated: true, user: { id: 'me' }, status: 'ready', can: () => true },
) =>
  render(
    <MemoryRouter>
      <ThemeProvider>
        <ToastProvider>
          <AccessProvider value={access}>{ui}</AccessProvider>
        </ToastProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );

const roles = [
  {
    id: 'r-admin',
    key: 'admin',
    name: 'Administrator',
    description: 'Everything',
    isSystem: true,
    permissions: ['*'],
  },
  {
    id: 'r-ed',
    key: 'editor',
    name: 'Editor',
    description: null,
    isSystem: false,
    permissions: ['users.read', 'roles.read'],
  },
];

function fakeRoles(overrides = {}) {
  return {
    listRoles: vi.fn(async () => roles),
    createRole: vi.fn(async () => 'new'),
    updateRole: vi.fn(async () => {}),
    deleteRole: vi.fn(async () => {}),
    getMyPermissions: vi.fn(async () => ['users.read']),
    listUserRoleIds: vi.fn(async () => ['r-ed']),
    assignRole: vi.fn(async () => {}),
    removeRole: vi.fn(async () => {}),
    ...overrides,
  };
}

describe('RolesProvider', () => {
  function Probe() {
    const { status, can, isAuthenticated } = useAccess();
    return <p>{`${isAuthenticated}|${status}|${can('users.read')}|${can('users.manage')}`}</p>;
  }
  const wrap = (service, access) =>
    render(
      <AccessProvider value={access}>
        <RolesProvider service={service}>
          <Probe />
        </RolesProvider>
      </AccessProvider>,
    );

  it('loads permissions for the signed-in user and stays loading until they arrive', async () => {
    let resolve;
    const service = fakeRoles({ getMyPermissions: () => new Promise((r) => (resolve = r)) });
    wrap(service, { isAuthenticated: true, user: { id: 'u1' }, status: 'ready' });
    expect(screen.getByText('true|loading|false|false')).toBeInTheDocument();
    await act(async () => resolve(['users.read']));
    expect(screen.getByText('true|ready|true|false')).toBeInTheDocument();
  });

  it('does not load anything for anonymous visitors', () => {
    const service = fakeRoles();
    wrap(service, { isAuthenticated: false, user: null, status: 'ready' });
    expect(screen.getByText('false|ready|false|false')).toBeInTheDocument();
    expect(service.getMyPermissions).not.toHaveBeenCalled();
  });

  it('fails closed (no permissions) when loading fails', async () => {
    const service = fakeRoles({ getMyPermissions: vi.fn().mockRejectedValue(new Error('boom')) });
    wrap(service, { isAuthenticated: true, user: { id: 'u1' }, status: 'ready' });
    expect(await screen.findByText('true|ready|false|false')).toBeInTheDocument();
  });

  it('expands wildcards and makes guarded routes wait, then allow', async () => {
    const service = fakeRoles({ getMyPermissions: async () => ['users.*'] });
    render(
      <MemoryRouter>
        <AccessProvider value={{ isAuthenticated: true, user: { id: 'u1' }, status: 'ready' }}>
          <RolesProvider service={service}>
            <RouteGuard access="protected" permission="users.manage">
              <p>admin page</p>
            </RouteGuard>
          </RolesProvider>
        </AccessProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('admin page')).toBeInTheDocument();
  });

  it('shows "no access" for a signed-in user lacking the permission', async () => {
    const service = fakeRoles({ getMyPermissions: async () => ['users.read'] });
    render(
      <MemoryRouter>
        <AccessProvider value={{ isAuthenticated: true, user: { id: 'u1' }, status: 'ready' }}>
          <RolesProvider service={service}>
            <RouteGuard access="protected" permission="roles.manage">
              <p>secret</p>
            </RouteGuard>
          </RolesProvider>
        </AccessProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/don.t have access/i)).toBeInTheDocument();
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
  });
});

describe('RolesPage', () => {
  it('lists roles; system roles have no edit or delete buttons', async () => {
    shell(<RolesPage service={fakeRoles()} />);
    expect(await screen.findByText('Editor')).toBeInTheDocument();
    expect(screen.getByText('System')).toBeInTheDocument();
    expect(screen.getByText('All')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'New role' })).toBeInTheDocument();
  });

  it('hides management controls without roles.manage', async () => {
    shell(<RolesPage service={fakeRoles()} />, {
      isAuthenticated: true,
      status: 'ready',
      can: (p) => p === 'roles.read',
    });
    await screen.findByText('Editor');
    expect(screen.queryByRole('button', { name: 'New role' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('creates a role from the dialog with grouped permissions', async () => {
    permissionRegistry.clear();
    permissionRegistry.add('users', [
      { key: 'users.read', description: 'View users' },
      { key: 'users.manage', description: 'Manage users' },
    ]);
    const service = fakeRoles();
    shell(<RolesPage service={service} />);
    await screen.findByText('Editor');
    await userEvent.click(screen.getByRole('button', { name: 'New role' }));
    const dialog = screen.getByRole('dialog', { name: 'New role' });
    await userEvent.type(within(dialog).getByLabelText(/^name/i), 'Front Desk');
    expect(within(dialog).getByLabelText(/^key/i)).toHaveValue('front-desk');
    await userEvent.click(within(dialog).getByLabelText(/users\.read/));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create role' }));
    await waitFor(() =>
      expect(service.createRole).toHaveBeenCalledWith({
        name: 'Front Desk',
        key: 'front-desk',
        description: '',
        permissions: ['users.read'],
      }),
    );
    expect(await screen.findByText('Role created')).toBeInTheDocument();
    permissionRegistry.clear();
  });

  it('edits an existing role and confirms before deleting', async () => {
    const service = fakeRoles();
    shell(<RolesPage service={service} />);
    await screen.findByText('Editor');
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Editor' });
    expect(within(dialog).getByLabelText(/^key/i)).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() =>
      expect(service.updateRole).toHaveBeenCalledWith(
        'r-ed',
        expect.objectContaining({ name: 'Editor', permissions: ['roles.read', 'users.read'] }),
      ),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(service.deleteRole).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete role' }));
    await waitFor(() => expect(service.deleteRole).toHaveBeenCalledWith('r-ed'));
  });

  it('shows load and save errors in plain language', async () => {
    shell(
      <RolesPage service={fakeRoles({ listRoles: vi.fn().mockRejectedValue(new Error('x')) })} />,
    );
    expect(await screen.findByText('Could not load roles')).toBeInTheDocument();
  });

  it('shows the database message when saving fails and keeps the dialog open', async () => {
    permissionRegistry.clear();
    const service = fakeRoles({
      createRole: vi
        .fn()
        .mockRejectedValue(new AppError('x', { userMessage: 'That record already exists.' })),
    });
    shell(<RolesPage service={service} />);
    await screen.findByText('Editor');
    await userEvent.click(screen.getByRole('button', { name: 'New role' }));
    await userEvent.type(screen.getByLabelText(/^name/i), 'Dup');
    await userEvent.click(screen.getByRole('button', { name: 'Create role' }));
    expect(await screen.findByText('That record already exists.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('validates the role form', async () => {
    const onSave = vi.fn();
    shell(<RoleFormDialog open role={null} onClose={() => {}} onSave={onSave} />);
    await userEvent.click(screen.getByRole('button', { name: 'Create role' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a role name.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^name/i), 'A');
    await userEvent.clear(screen.getByLabelText(/^key/i));
    await userEvent.type(screen.getByLabelText(/^key/i), 'Bad Key');
    await userEvent.click(screen.getByRole('button', { name: 'Create role' }));
    expect(screen.getByText(/Use lowercase letters/)).toBeInTheDocument();
    expect(keyFromName('  Front Desk / Staff!  ')).toBe('front-desk-staff');
  });
});

describe('UserRolesDialog', () => {
  it('shows held roles and toggles assignment, recording who assigned', async () => {
    const service = fakeRoles();
    const onChanged = vi.fn();
    shell(
      <UserRolesDialog
        open
        user={{ id: 'u1', name: 'Amina' }}
        service={service}
        onClose={() => {}}
        onChanged={onChanged}
      />,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Roles for Amina' });
    const editor = await within(dialog).findByLabelText(/Editor/);
    expect(editor).toBeChecked();
    expect(within(dialog).getByLabelText(/Administrator/)).not.toBeChecked();
    await userEvent.click(within(dialog).getByLabelText(/Administrator/));
    await waitFor(() => expect(service.assignRole).toHaveBeenCalledWith('u1', 'r-admin', 'me'));
    await userEvent.click(editor);
    await waitFor(() => expect(service.removeRole).toHaveBeenCalledWith('u1', 'r-ed'));
    expect(onChanged).toHaveBeenCalledTimes(2);
  });

  it('is read-only without roles.assign', async () => {
    shell(
      <UserRolesDialog
        open
        user={{ id: 'u1', name: 'Amina' }}
        service={fakeRoles()}
        onClose={() => {}}
      />,
      { isAuthenticated: true, user: { id: 'me' }, status: 'ready', can: () => false },
    );
    const box = await screen.findByLabelText(/Editor/);
    expect(box).toBeDisabled();
    expect(screen.getByText(/do not have permission to change them/)).toBeInTheDocument();
  });

  it('reports failures without changing the checkbox', async () => {
    const service = fakeRoles({
      assignRole: vi
        .fn()
        .mockRejectedValue(
          new AppError('x', { userMessage: "You don't have permission to do that." }),
        ),
    });
    shell(
      <UserRolesDialog
        open
        user={{ id: 'u1', name: 'Amina' }}
        service={service}
        onClose={() => {}}
      />,
    );
    const admin = await screen.findByLabelText(/Administrator/);
    await userEvent.click(admin);
    expect(await screen.findByText('Could not assign the role')).toBeInTheDocument();
    expect(admin).not.toBeChecked();
  });
});
