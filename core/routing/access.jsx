import { createContext, useContext, useMemo } from 'react';

/**
 * Access context. The Authentication and Roles modules provide the real value;
 * until then the core treats everyone as an anonymous visitor.
 *
 * @typedef {object} AccessValue
 * @property {'loading'|'ready'} status
 * @property {object|null} user
 * @property {boolean} isAuthenticated
 * @property {(permission: string) => boolean} can
 */

/** @type {AccessValue} */
export const anonymousAccess = {
  status: 'ready',
  user: null,
  isAuthenticated: false,
  can: () => false,
};

const AccessContext = createContext(anonymousAccess);

/** @param {{value?: Partial<AccessValue>, children: any}} props */
export function AccessProvider({ value, children }) {
  const merged = useMemo(() => ({ ...anonymousAccess, ...value }), [value]);
  return <AccessContext.Provider value={merged}>{children}</AccessContext.Provider>;
}

/** @returns {AccessValue} */
export function useAccess() {
  return useContext(AccessContext);
}
