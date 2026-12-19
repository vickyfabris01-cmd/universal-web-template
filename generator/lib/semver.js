// @ts-check
/** Minimal semantic-version helpers (no dependencies) for manifest compatibility checks. */

/** @param {string} v @returns {[number, number, number]|null} */
export function parseVersion(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v).trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** @param {string} a @param {string} b @returns {number} negative, zero or positive */
export function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) throw new Error(`Invalid version: ${!pa ? a : b}`);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/**
 * Expands one token into [operator, version] comparators.
 * Supports: ">=1.2.0", ">1.0.0", "<=", "<", "=1.0.0", "1.0.0", "^1.2.0", "~1.2.0", "*".
 * @param {string} token @returns {[string, string][]}
 */
function expand(token) {
  if (token === '*' || token === '') return [];
  const m = /^(>=|<=|>|<|=|\^|~)?(\d+\.\d+\.\d+)$/.exec(token);
  if (!m) throw new Error(`Invalid version range: ${token}`);
  const [, op = '=', version] = m;
  const [maj, min] = /** @type {[number, number, number]} */ (parseVersion(version));
  if (op === '^') {
    const upper = maj > 0 ? `${maj + 1}.0.0` : `0.${min + 1}.0`;
    return [
      ['>=', version],
      ['<', upper],
    ];
  }
  if (op === '~')
    return [
      ['>=', version],
      ['<', `${maj}.${min + 1}.0`],
    ];
  return [[op, version]];
}

/** True when `version` satisfies every comparator in `range` (space separated). */
export function satisfies(version, range) {
  if (!parseVersion(version)) return false;
  const comparators = range.trim().split(/\s+/).flatMap(expand);
  return comparators.every(([op, v]) => {
    const c = compareVersions(version, v);
    return { '>=': c >= 0, '>': c > 0, '<=': c <= 0, '<': c < 0, '=': c === 0 }[op];
  });
}

/** @param {string} range */
export function isValidRange(range) {
  try {
    range.trim().split(/\s+/).flatMap(expand);
    return range.trim().length > 0;
  } catch {
    return false;
  }
}
