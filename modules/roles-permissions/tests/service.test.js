import { describe, expect, it } from 'vitest';
import { createFakeSupabase, opsFor } from '@core/testing/fakeSupabase.js';
import { createRolesService } from '../services/rolesService.js';

const svc = (options) => {
  const fake = createFakeSupabase(options);
  return { ...fake, service: createRolesService({ getClient: () => fake.client }) };
};

describe('rolesService', () => {
  it('lists roles with sorted permissions', async () => {
    const { service, log } = svc({
      tables: {
        roles: {
          data: [
            {
              id: 'r1',
              key: 'editor',
              name: 'Editor',
              description: null,
              is_system: false,
              role_permissions: [{ permission_key: 'b.read' }, { permission_key: 'a.read' }],
            },
          ],
          error: null,
        },
      },
    });
    expect(await service.listRoles()).toEqual([
      {
        id: 'r1',
        key: 'editor',
        name: 'Editor',
        description: null,
        isSystem: false,
        permissions: ['a.read', 'b.read'],
      },
    ]);
    expect(opsFor(log, 'roles')[0]).toEqual(['select', '*, role_permissions(permission_key)']);
  });

  it('creates and updates roles through the atomic SQL functions', async () => {
    const { service, log } = svc({
      rpc: {
        create_role: { data: 'new-id', error: null },
        update_role: { data: null, error: null },
      },
    });
    expect(
      await service.createRole({ key: 'editor', name: 'Editor', permissions: ['a.read'] }),
    ).toBe('new-id');
    expect(log[0]).toEqual({
      rpc: 'create_role',
      args: {
        role_key: 'editor',
        role_name: 'Editor',
        role_description: '',
        permission_keys: ['a.read'],
      },
    });
    await service.updateRole('r1', { name: 'Editors', description: 'd', permissions: [] });
    expect(log[1]).toEqual({
      rpc: 'update_role',
      args: { target_role: 'r1', role_name: 'Editors', role_description: 'd', permission_keys: [] },
    });
  });

  it('maps permission errors from the database to friendly errors', async () => {
    const { service } = svc({
      rpc: { create_role: { data: null, error: { code: '42501', message: 'permission denied' } } },
    });
    await expect(
      service.createRole({ key: 'x', name: 'X', permissions: [] }),
    ).rejects.toMatchObject({
      kind: 'permission',
      userMessage: expect.stringMatching(/permission/),
    });
  });

  it('reads my permissions and user role ids', async () => {
    const { service } = svc({
      rpc: { my_permissions: { data: ['users.*'], error: null } },
      tables: { user_roles: { data: [{ role_id: 'r1' }, { role_id: 'r2' }], error: null } },
    });
    expect(await service.getMyPermissions()).toEqual(['users.*']);
    expect(await service.listUserRoleIds('u1')).toEqual(['r1', 'r2']);
  });

  it('groups roles by user for list screens, and skips the query for no users', async () => {
    const { service, log } = svc({
      tables: {
        user_roles: {
          data: [
            { user_id: 'u1', roles: { id: 'r1', key: 'admin', name: 'Administrator' } },
            { user_id: 'u1', roles: { id: 'r2', key: 'member', name: 'Member' } },
            { user_id: 'u2', roles: { id: 'r2', key: 'member', name: 'Member' } },
          ],
          error: null,
        },
      },
    });
    expect(await service.listRolesForUsers([])).toEqual({});
    expect(log).toHaveLength(0);
    const map = await service.listRolesForUsers(['u1', 'u2']);
    expect(map.u1.map((r) => r.key)).toEqual(['admin', 'member']);
    expect(map.u2).toHaveLength(1);
  });

  it('assigns with the assigning user recorded, removes and deletes', async () => {
    const { service, log } = svc({
      tables: { user_roles: { data: null, error: null }, roles: { data: null, error: null } },
    });
    await service.assignRole('u1', 'r1', 'admin1');
    expect(opsFor(log, 'user_roles', 0)).toEqual([
      ['insert', { user_id: 'u1', role_id: 'r1', assigned_by: 'admin1' }],
    ]);
    await service.removeRole('u1', 'r1');
    expect(opsFor(log, 'user_roles', 1)).toEqual([
      ['delete'],
      ['eq', 'user_id', 'u1'],
      ['eq', 'role_id', 'r1'],
    ]);
    await service.deleteRole('r1');
    expect(opsFor(log, 'roles')).toEqual([['delete'], ['eq', 'id', 'r1']]);
  });
});
