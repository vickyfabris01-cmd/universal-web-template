import { describe, expect, it } from 'vitest';
import {
  canAll,
  canAny,
  canOnResource,
  createPermissionChecker,
  permissionMatches,
} from '../permissions/checker.js';

describe('permission matching', () => {
  it.each([
    ['users.read', 'users.read', true],
    ['users.read', 'users.manage', false],
    ['users.*', 'users.read', true],
    ['users.*', 'users.manage', true],
    ['users.*', 'roles.read', false],
    ['users.*', 'usersx.read', false],
    ['*', 'anything.at_all', true],
    ['roles.read', 'roles.*', false],
  ])('%s grants %s -> %s', (granted, wanted, expected) => {
    expect(permissionMatches(granted, wanted)).toBe(expected);
  });

  it('builds a checker from a list and ignores empty or non-string requests', () => {
    const can = createPermissionChecker(['users.read', 'billing.*']);
    expect(can('users.read')).toBe(true);
    expect(can('billing.refund')).toBe(true);
    expect(can('users.manage')).toBe(false);
    expect(can('')).toBe(false);
    expect(can(undefined)).toBe(false);
    expect(createPermissionChecker([])('users.read')).toBe(false);
    expect(createPermissionChecker(new Set(['*']))('x.y')).toBe(true);
  });

  it('combines checks', () => {
    const can = createPermissionChecker(['a.read']);
    expect(canAny(can, ['a.read', 'b.read'])).toBe(true);
    expect(canAny(can, ['b.read'])).toBe(false);
    expect(canAll(can, ['a.read', 'b.read'])).toBe(false);
    expect(canAll(can, ['a.read'])).toBe(true);
  });

  it('allows record owners without the broad permission', () => {
    const can = createPermissionChecker([]);
    expect(canOnResource(can, 'docs.edit', { ownerId: 'u1', userId: 'u1' })).toBe(true);
    expect(canOnResource(can, 'docs.edit', { ownerId: 'u2', userId: 'u1' })).toBe(false);
    expect(canOnResource(can, 'docs.edit', { ownerId: null, userId: null })).toBe(false);
    expect(
      canOnResource(createPermissionChecker(['docs.*']), 'docs.edit', {
        ownerId: 'u2',
        userId: 'u1',
      }),
    ).toBe(true);
  });
});
