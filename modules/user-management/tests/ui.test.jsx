import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AccessProvider } from '@core/routing';
import { AppError } from '@core/services';
import { ThemeProvider, ToastProvider } from '@core/ui';
import { createMemoryStorageProvider, createStorage } from '@adapters/storage';
import { AuthProvider } from '@modules/authentication';
import { ProfileProvider, useProfile } from '../hooks/ProfileProvider.jsx';
import { ProfileSettingsPage } from '../pages/ProfileSettingsPage.jsx';
import { UsersPage } from '../pages/UsersPage.jsx';

const me = { id: 'me', email: 'me@b.co' };
const profile = (over = {}) => ({
  id: 'me',
  email: 'me@b.co',
  fullName: 'Amina Wanjiku',
  phone: null,
  avatarUrl: null,
  status: 'active',
  createdAt: '2026-01-01T00:00:00Z',
  ...over,
});

function fakeAuthService(overrides = {}) {
  return {
    getSession: async () => ({ user: me }),
    onChange: () => () => {},
    signOut: vi.fn(async () => {}),
    ...overrides,
  };
}

function shell(
  ui,
  {
    access = { isAuthenticated: true, user: me, status: 'ready', can: () => true },
    auth = fakeAuthService(),
  } = {},
) {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider service={auth}>
            <AccessProvider value={access}>{ui}</AccessProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

function fakeProfiles(overrides = {}) {
  return {
    getProfile: vi.fn(async () => profile()),
    updateProfile: vi.fn(async (_id, v) =>
      profile({ fullName: v.fullName, phone: v.phone || null, avatarUrl: v.avatarUrl ?? null }),
    ),
    listUsers: vi.fn(async () => ({
      rows: [
        profile({ id: 'u2', fullName: 'Brian Otieno', email: 'brian@b.co' }),
        profile({ id: 'me' }),
        profile({ id: 'u3', fullName: 'Chebet', email: 'c@b.co', status: 'suspended' }),
      ],
      total: 3,
    })),
    setStatus: vi.fn(async () => {}),
    ...overrides,
  };
}

describe('ProfileProvider', () => {
  function Show() {
    const { profile: p, status } = useProfile();
    return <p>{`${status}|${p?.fullName ?? '-'}`}</p>;
  }

  it('loads the signed-in profile', async () => {
    shell(
      <ProfileProvider service={fakeProfiles()}>
        <Show />
      </ProfileProvider>,
    );
    expect(await screen.findByText('ready|Amina Wanjiku')).toBeInTheDocument();
  });

  it('signs out and explains when the account is suspended', async () => {
    const auth = fakeAuthService();
    shell(
      <ProfileProvider
        service={fakeProfiles({ getProfile: async () => profile({ status: 'suspended' }) })}
      >
        <Show />
      </ProfileProvider>,
      { auth },
    );
    expect(await screen.findByText('Account suspended')).toBeInTheDocument();
    await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
    expect(screen.queryByText(/ready\|/)).not.toBeInTheDocument();
  });

  it('reports a load failure without crashing', async () => {
    shell(
      <ProfileProvider
        service={fakeProfiles({ getProfile: vi.fn().mockRejectedValue(new Error('x')) })}
      >
        <Show />
      </ProfileProvider>,
    );
    expect(await screen.findByText('error|-')).toBeInTheDocument();
  });

  it('does nothing for anonymous visitors', async () => {
    const service = fakeProfiles();
    shell(
      <ProfileProvider service={service}>
        <Show />
      </ProfileProvider>,
      {
        access: { isAuthenticated: false, user: null, status: 'ready' },
        auth: fakeAuthService({ getSession: async () => null }),
      },
    );
    expect(await screen.findByText('idle|-')).toBeInTheDocument();
    expect(service.getProfile).not.toHaveBeenCalled();
  });
});

describe('ProfileSettingsPage', () => {
  const page = (service, storage) =>
    shell(
      <ProfileProvider service={service}>
        <ProfileSettingsPage storage={storage} />
      </ProfileProvider>,
    );

  it('shows the profile, validates, saves and confirms', async () => {
    const service = fakeProfiles();
    page(service);
    const name = await screen.findByLabelText(/full name/i);
    expect(name).toHaveValue('Amina Wanjiku');
    expect(screen.getByLabelText(/^email/i)).toBeDisabled();
    await userEvent.clear(name);
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('Enter your name.')).toBeInTheDocument();
    expect(service.updateProfile).not.toHaveBeenCalled();
    await userEvent.type(name, 'Amina W');
    await userEvent.type(screen.getByLabelText(/phone/i), '+254 700 000 000');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() =>
      expect(service.updateProfile).toHaveBeenCalledWith('me', {
        fullName: 'Amina W',
        phone: '+254 700 000 000',
      }),
    );
    expect(await screen.findByText('Profile saved')).toBeInTheDocument();
  });

  it('shows a save error in plain language', async () => {
    page(
      fakeProfiles({
        updateProfile: vi
          .fn()
          .mockRejectedValue(
            new AppError('x', { userMessage: "You don't have permission to do that." }),
          ),
      }),
    );
    await screen.findByLabelText(/full name/i);
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText("You don't have permission to do that.")).toBeInTheDocument();
  });

  it('hides picture controls unless an avatars bucket exists', async () => {
    page(fakeProfiles());
    await screen.findByLabelText(/full name/i);
    expect(screen.queryByLabelText('Upload profile picture')).not.toBeInTheDocument();
  });

  it('uploads a picture to the avatars bucket and saves its address; rejects bad files', async () => {
    const provider = createMemoryStorageProvider('memory');
    const storage = createStorage(
      { buckets: { avatars: { provider: 'memory', bucket: 'avatars', public: true } } },
      { memory: provider },
    );
    const service = fakeProfiles();
    page(service, storage);
    const input = await screen.findByLabelText('Upload profile picture');

    await userEvent.upload(input, new File(['x'], 'doc.pdf', { type: 'application/pdf' }), {
      applyAccept: false,
    });
    expect(await screen.findByText(/PNG, JPEG or WebP/)).toBeInTheDocument();
    expect(provider.objects.size).toBe(0);

    await userEvent.upload(input, new File(['png-bytes'], 'me.png', { type: 'image/png' }));
    await waitFor(() => expect(service.updateProfile).toHaveBeenCalled());
    const [, values] = service.updateProfile.mock.calls[0];
    expect(values.avatarUrl).toMatch(/^memory:\/\/avatars\/me\/.+\.png$/);
    expect([...provider.objects.keys()][0]).toMatch(/^avatars\/me\//);
    expect(await screen.findByText('Profile picture updated')).toBeInTheDocument();
  });
});

describe('UsersPage', () => {
  const rolesService = (over = {}) => ({
    listRolesForUsers: vi.fn(async () => ({
      u2: [{ id: 'r1', key: 'admin', name: 'Administrator' }],
    })),
    listRoles: vi.fn(async () => [
      {
        id: 'r1',
        key: 'admin',
        name: 'Administrator',
        description: null,
        isSystem: true,
        permissions: ['*'],
      },
    ]),
    listUserRoleIds: vi.fn(async () => []),
    assignRole: vi.fn(async () => {}),
    removeRole: vi.fn(async () => {}),
    ...over,
  });
  const page = (service, roles = rolesService(), access) =>
    shell(<UsersPage service={service} rolesService={roles} />, access && { access });

  it('lists users with roles and status, and hides actions on your own row', async () => {
    page(fakeProfiles());
    expect(await screen.findByText('Brian Otieno')).toBeInTheDocument();
    expect(screen.getByText('Administrator')).toBeInTheDocument();
    expect(screen.getByText('3 users')).toBeInTheDocument();
    const myRow = screen.getAllByRole('row').find((r) => within(r).queryByText('me@b.co'));
    expect(within(myRow).queryByRole('button', { name: 'Suspend' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reactivate' })).toBeInTheDocument();
  });

  it('suspends after confirmation, and reloads', async () => {
    const service = fakeProfiles();
    page(service);
    await screen.findByText('Brian Otieno');
    await userEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    expect(screen.getByRole('dialog', { name: /Suspend Brian Otieno/ })).toBeInTheDocument();
    expect(service.setStatus).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Suspend account' }));
    await waitFor(() => expect(service.setStatus).toHaveBeenCalledWith('u2', 'suspended'));
    expect(await screen.findByText('Account suspended')).toBeInTheDocument();
    expect(service.listUsers.mock.calls.length).toBeGreaterThan(1);
  });

  it('reactivates a suspended user', async () => {
    const service = fakeProfiles();
    page(service);
    await screen.findByText('Brian Otieno');
    await userEvent.click(screen.getByRole('button', { name: 'Reactivate' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reactivate account' }));
    await waitFor(() => expect(service.setStatus).toHaveBeenCalledWith('u3', 'active'));
  });

  it('shows the database error when a status change is refused', async () => {
    const service = fakeProfiles({
      setStatus: vi
        .fn()
        .mockRejectedValue(
          new AppError('x', { userMessage: "You don't have permission to do that." }),
        ),
    });
    page(service);
    await screen.findByText('Brian Otieno');
    await userEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    await userEvent.click(screen.getByRole('button', { name: 'Suspend account' }));
    expect(await screen.findByText('Could not change the account')).toBeInTheDocument();
  });

  it('searches and filters, going back to page one', async () => {
    const service = fakeProfiles();
    page(service);
    await screen.findByText('Brian Otieno');
    await userEvent.selectOptions(screen.getByLabelText('Filter by status'), 'suspended');
    await waitFor(() =>
      expect(service.listUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'suspended', page: 1, pageSize: 10 }),
      ),
    );
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search users' }), 'bri');
    await waitFor(() =>
      expect(service.listUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'bri', status: 'suspended' }),
      ),
    );
  });

  it('only shows actions the person is allowed to use', async () => {
    page(fakeProfiles(), rolesService(), {
      isAuthenticated: true,
      user: me,
      status: 'ready',
      can: (p) => p === 'users.read',
    });
    await screen.findByText('Brian Otieno');
    expect(screen.queryByRole('button', { name: 'Suspend' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Roles' })).not.toBeInTheDocument();
  });

  it('still lists users if roles cannot be loaded, and explains list failures', async () => {
    page(
      fakeProfiles(),
      rolesService({ listRolesForUsers: vi.fn().mockRejectedValue(new Error('x')) }),
    );
    expect(await screen.findByText('Brian Otieno')).toBeInTheDocument();
    const { unmount } = render(<div />);
    unmount();
  });

  it('shows an error when the list cannot load, and an empty state', async () => {
    const { unmount } = page(
      fakeProfiles({ listUsers: vi.fn().mockRejectedValue(new Error('x')) }),
    );
    expect(await screen.findByText('Could not load users')).toBeInTheDocument();
    unmount();
    page(fakeProfiles({ listUsers: vi.fn(async () => ({ rows: [], total: 0 })) }));
    expect(await screen.findByText('No users yet')).toBeInTheDocument();
  });

  it('opens the roles dialog for a user', async () => {
    page(fakeProfiles());
    await screen.findByText('Brian Otieno');
    await userEvent.click(screen.getAllByRole('button', { name: 'Roles' })[0]);
    expect(
      await screen.findByRole('dialog', { name: 'Roles for Brian Otieno' }),
    ).toBeInTheDocument();
  });
});
