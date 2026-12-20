// @ts-check
import { getSupabase } from '@core/database';
import { runQuery } from '@core/database';

/**
 * @typedef {{id: string, key: string, name: string, description: string|null, isSystem: boolean, permissions: string[]}} Role
 */

/** @param {any} row @returns {Role} */
const toRole = (row) => ({
  id: row.id,
  key: row.key,
  name: row.name,
  description: row.description ?? null,
  isSystem: Boolean(row.is_system),
  permissions: (row.role_permissions ?? []).map((/** @type {any} */ p) => p.permission_key).sort(),
});

/**
 * Role administration and assignment. Row-level security and the SQL functions are the real
 * enforcement; these methods just call them and shape the results.
 * @param {{getClient?: () => any}} [options]
 */
export function createRolesService({ getClient = getSupabase } = {}) {
  return {
    /** @returns {Promise<Role[]>} */
    async listRoles() {
      const rows = await runQuery('roles.list', () =>
        getClient().from('roles').select('*, role_permissions(permission_key)').order('name'),
      );
      return (rows ?? []).map(toRole);
    },

    /** @param {{key: string, name: string, description?: string, permissions: string[]}} input @returns {Promise<string>} new role id */
    createRole({ key, name, description = '', permissions }) {
      return runQuery('roles.create', () =>
        getClient().rpc('create_role', {
          role_key: key,
          role_name: name,
          role_description: description,
          permission_keys: permissions,
        }),
      );
    },

    /** @param {string} id @param {{name: string, description?: string, permissions: string[]}} input */
    async updateRole(id, { name, description = '', permissions }) {
      await runQuery('roles.update', () =>
        getClient().rpc('update_role', {
          target_role: id,
          role_name: name,
          role_description: description,
          permission_keys: permissions,
        }),
      );
    },

    /** @param {string} id */
    async deleteRole(id) {
      await runQuery('roles.delete', () => getClient().from('roles').delete().eq('id', id));
    },

    /** The signed-in user's permission keys (wildcards not expanded). @returns {Promise<string[]>} */
    async getMyPermissions() {
      const rows = await runQuery('roles.myPermissions', () => getClient().rpc('my_permissions'));
      return rows ?? [];
    },

    /** Role ids held by one user. @param {string} userId @returns {Promise<string[]>} */
    async listUserRoleIds(userId) {
      const rows = await runQuery('roles.userRoles', () =>
        getClient().from('user_roles').select('role_id').eq('user_id', userId),
      );
      return (rows ?? []).map((/** @type {any} */ r) => r.role_id);
    },

    /** Roles for many users at once, for list screens. @param {string[]} userIds @returns {Promise<Record<string, {id: string, key: string, name: string}[]>>} */
    async listRolesForUsers(userIds) {
      if (userIds.length === 0) return {};
      const rows = await runQuery('roles.forUsers', () =>
        getClient()
          .from('user_roles')
          .select('user_id, roles(id, key, name)')
          .in('user_id', userIds),
      );
      /** @type {Record<string, any[]>} */
      const out = {};
      for (const row of rows ?? []) (out[row.user_id] ??= []).push(row.roles);
      return out;
    },

    /** @param {string} userId @param {string} roleId @param {string} assignedBy */
    async assignRole(userId, roleId, assignedBy) {
      await runQuery('roles.assign', () =>
        getClient()
          .from('user_roles')
          .insert({ user_id: userId, role_id: roleId, assigned_by: assignedBy }),
      );
    },

    /** @param {string} userId @param {string} roleId */
    async removeRole(userId, roleId) {
      await runQuery('roles.remove', () =>
        getClient().from('user_roles').delete().eq('user_id', userId).eq('role_id', roleId),
      );
    },
  };
}
