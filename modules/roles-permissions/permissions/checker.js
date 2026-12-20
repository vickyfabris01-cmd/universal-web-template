// @ts-check
/**
 * Permission matching shared by the client. The database applies the same rules in has_permission().
 *   "users.read"  matches only itself
 *   "users.*"     matches every "users.<anything>"
 *   "*"           matches everything
 */

/** @param {string} granted @param {string} wanted */
export function permissionMatches(granted, wanted) {
  if (granted === '*' || granted === wanted) return true;
  return granted.endsWith('.*') && wanted.startsWith(granted.slice(0, -1));
}

/**
 * @param {Iterable<string>} granted
 * @returns {(permission: string) => boolean}
 */
export function createPermissionChecker(granted) {
  const list = [...granted];
  return (permission) =>
    typeof permission === 'string' &&
    permission !== '' &&
    list.some((g) => permissionMatches(g, permission));
}

/** True if the checker satisfies at least one of several permissions. @param {(p: string) => boolean} can @param {string[]} anyOf */
export const canAny = (can, anyOf) => anyOf.some((p) => can(p));

/** True if the checker satisfies all of them. @param {(p: string) => boolean} can @param {string[]} allOf */
export const canAll = (can, allOf) => allOf.every((p) => can(p));

/**
 * Resource-level rule: a permission like "documents.edit" for anything, or ownership of the record.
 * @param {(p: string) => boolean} can @param {string} permission @param {{ownerId?: string|null, userId?: string|null}} resource
 */
export function canOnResource(can, permission, { ownerId, userId }) {
  return can(permission) || Boolean(ownerId && userId && ownerId === userId);
}
