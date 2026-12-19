// @ts-check
/** Joins class names; accepts strings, arrays and { className: condition } objects. @param {...any} args */
export function cx(...args) {
  /** @type {string[]} */
  const out = [];
  for (const arg of args) {
    if (!arg) continue;
    if (typeof arg === 'string') out.push(arg);
    else if (Array.isArray(arg)) {
      const inner = cx(...arg);
      if (inner) out.push(inner);
    } else if (typeof arg === 'object') {
      for (const [name, on] of Object.entries(arg)) if (on) out.push(name);
    }
  }
  return out.join(' ');
}
