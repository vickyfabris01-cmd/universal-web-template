import { describe, expect, it } from 'vitest';
import { createFakeSupabase, opsFor } from '@core/testing/fakeSupabase.js';
import { cleanSearch, createProfileService, toProfile } from '../services/profileService.js';
import { profileSchema, validateAvatarFile } from '../validation/schemas.js';
import { validate } from '@core/services';

const row = {
  id: 'u1',
  email: 'a@b.co',
  full_name: 'Amina',
  phone: null,
  avatar_url: null,
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
};
const make = (options) => {
  const fake = createFakeSupabase(options);
  return { ...fake, service: createProfileService({ getClient: () => fake.client }) };
};

describe('profile mapping and search cleaning', () => {
  it('maps rows and tolerates missing values', () => {
    expect(toProfile(row)).toEqual({
      id: 'u1',
      email: 'a@b.co',
      fullName: 'Amina',
      phone: null,
      avatarUrl: null,
      status: 'active',
      createdAt: '2026-01-01T00:00:00Z',
    });
    expect(toProfile({ id: 'x', status: 'weird' }).status).toBe('active');
    expect(toProfile({ id: 'x', status: 'suspended' }).status).toBe('suspended');
  });

  it('removes characters that could change a filter', () => {
    expect(cleanSearch('a,b)(or=1 %_ "x"')).toBe('a b or=1 _ x');
    expect(cleanSearch('  spaced   out ')).toBe('spaced out');
    expect(cleanSearch('x'.repeat(200))).toHaveLength(80);
  });
});

describe('profileService', () => {
  it('gets a profile, or null when there is none', async () => {
    expect(
      (await make({ tables: { profiles: { data: row, error: null } } }).service.getProfile('u1'))
        .fullName,
    ).toBe('Amina');
    expect(
      await make({ tables: { profiles: { data: null, error: null } } }).service.getProfile('u1'),
    ).toBeNull();
  });

  it('updates only the editable columns and nulls an empty phone', async () => {
    const { service, log } = make({
      tables: { profiles: { data: { ...row, full_name: 'New', phone: null }, error: null } },
    });
    const profile = await service.updateProfile('u1', { fullName: ' New ', phone: '  ' });
    expect(profile.fullName).toBe('New');
    expect(opsFor(log, 'profiles')[0]).toEqual(['update', { full_name: 'New', phone: null }]);
    await service.updateProfile('u1', {
      fullName: 'N',
      phone: '+254 700 000 000',
      avatarUrl: 'https://x/a.png',
    });
    expect(opsFor(log, 'profiles', 1)[0][1]).toEqual({
      full_name: 'N',
      phone: '+254 700 000 000',
      avatar_url: 'https://x/a.png',
    });
  });

  it('lists with filters, search and paging', async () => {
    const { service, log } = make({
      tables: { profiles: { data: [row], count: 23, error: null } },
    });
    const out = await service.listUsers({
      search: 'ami, na',
      status: 'suspended',
      page: 3,
      pageSize: 10,
    });
    expect(out.total).toBe(23);
    expect(out.rows[0].id).toBe('u1');
    const ops = opsFor(log, 'profiles');
    expect(ops).toContainEqual(['eq', 'status', 'suspended']);
    expect(ops).toContainEqual(['or', 'full_name.ilike.%ami na%,email.ilike.%ami na%']);
    expect(ops).toContainEqual(['range', 20, 29]);
    expect(ops).toContainEqual(['select', '*', { count: 'exact' }]);
  });

  it('skips filters when none are given', async () => {
    const { service, log } = make({ tables: { profiles: { data: [], count: 0, error: null } } });
    await service.listUsers();
    expect(opsFor(log, 'profiles').map((o) => o[0])).toEqual(['select', 'order', 'range']);
  });

  it('changes status through the guarded SQL function and surfaces permission errors', async () => {
    const { service, log } = make({ rpc: { set_user_status: { data: null, error: null } } });
    await service.setStatus('u2', 'suspended');
    expect(log[0]).toEqual({
      rpc: 'set_user_status',
      args: { target: 'u2', new_status: 'suspended' },
    });
    const denied = make({
      rpc: {
        set_user_status: { data: null, error: { code: '42501', message: 'permission denied' } },
      },
    });
    await expect(denied.service.setStatus('u2', 'suspended')).rejects.toMatchObject({
      kind: 'permission',
    });
  });
});

describe('validation', () => {
  it('checks name and phone', () => {
    expect(validate({ fullName: '', phone: '' }, profileSchema).errors.fullName).toBeDefined();
    expect(validate({ fullName: 'A', phone: 'abc' }, profileSchema).errors.phone).toMatch(
      /phone number/,
    );
    expect(validate({ fullName: 'A', phone: '+254 700 000 000' }, profileSchema).valid).toBe(true);
    expect(validate({ fullName: 'A', phone: '' }, profileSchema).valid).toBe(true);
  });

  it('accepts only small images', () => {
    expect(validateAvatarFile({ type: 'image/png', size: 1000 })).toBeNull();
    expect(validateAvatarFile({ type: 'application/pdf', size: 1000 })).toMatch(
      /PNG, JPEG or WebP/,
    );
    expect(validateAvatarFile({ type: 'image/png', size: 3 * 1024 * 1024 })).toMatch(
      /smaller than 2 MB/,
    );
  });
});
