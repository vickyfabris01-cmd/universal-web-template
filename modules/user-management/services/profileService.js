// @ts-check
import { getSupabase } from '@core/database';
import { runQuery } from '@core/database';

/**
 * @typedef {{id: string, email: string|null, fullName: string, phone: string|null, avatarUrl: string|null, status: 'active'|'suspended', createdAt: string}} Profile
 */

/** @param {any} row @returns {Profile} */
export const toProfile = (row) => ({
  id: row.id,
  email: row.email ?? null,
  fullName: row.full_name ?? '',
  phone: row.phone ?? null,
  avatarUrl: row.avatar_url ?? null,
  status: row.status === 'suspended' ? 'suspended' : 'active',
  createdAt: row.created_at,
});

/** Removes characters that have meaning in PostgREST filters and LIKE patterns. @param {string} text */
export const cleanSearch = (text) =>
  text
    .replace(/[,()*%\\"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);

/** @param {{getClient?: () => any}} [options] */
export function createProfileService({ getClient = getSupabase } = {}) {
  return {
    /** @param {string} id @returns {Promise<Profile|null>} */
    async getProfile(id) {
      const row = await runQuery('profiles.get', () =>
        getClient().from('profiles').select('*').eq('id', id).maybeSingle(),
      );
      return row ? toProfile(row) : null;
    },

    /** Edits the signed-in user's own profile. @param {string} id @param {{fullName: string, phone?: string|null, avatarUrl?: string|null}} values */
    async updateProfile(id, { fullName, phone, avatarUrl }) {
      /** @type {Record<string, any>} */
      const changes = { full_name: fullName.trim(), phone: phone?.trim() ? phone.trim() : null };
      if (avatarUrl !== undefined) changes.avatar_url = avatarUrl;
      const row = await runQuery('profiles.update', () =>
        getClient().from('profiles').update(changes).eq('id', id).select('*').single(),
      );
      return toProfile(row);
    },

    /**
     * Administrator list with search, status filter and paging.
     * @param {{search?: string, status?: 'active'|'suspended'|'', page?: number, pageSize?: number}} [params]
     * @returns {Promise<{rows: Profile[], total: number}>}
     */
    async listUsers({ search = '', status = '', page = 1, pageSize = 10 } = {}) {
      const term = cleanSearch(search);
      return runQuery('profiles.list', async () => {
        let query = getClient()
          .from('profiles')
          .select('*', { count: 'exact' })
          .order('created_at', { ascending: false });
        if (status) query = query.eq('status', status);
        if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%`);
        const from = (page - 1) * pageSize;
        const res = await query.range(from, from + pageSize - 1);
        return {
          data: { rows: (res.data ?? []).map(toProfile), total: res.count ?? 0 },
          error: res.error,
        };
      });
    },

    /** @param {string} id @param {'active'|'suspended'} status */
    async setStatus(id, status) {
      await runQuery('profiles.setStatus', () =>
        getClient().rpc('set_user_status', { target: id, new_status: status }),
      );
    },
  };
}
