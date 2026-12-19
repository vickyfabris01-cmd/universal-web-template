// @ts-check
/** Output sanitisation helpers. React escapes text by default; use these where it does not. */

const HTML_ESCAPES = /** @type {Record<string,string>} */ ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
});

/** @param {unknown} value */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

/** Removes anything that looks like an HTML tag. Not a substitute for a real HTML sanitiser. */
export function stripTags(value) {
  return String(value ?? '').replace(/<[^>]*>/g, '');
}

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Returns the URL if it is safe to put in an href/src, otherwise `fallback`.
 * Relative URLs are allowed. Blocks javascript:, data:, vbscript: and similar.
 * @param {unknown} url @param {string} [fallback]
 */
export function sanitizeUrl(url, fallback = '#') {
  const raw = String(url ?? '')
    .trim()
    // control characters and whitespace can be used to disguise a protocol
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f\s]+/g, '');
  if (!raw) return fallback;
  if (raw.startsWith('//')) return fallback;
  if (/^[/?#.]/.test(raw) || !/^[a-z][a-z0-9+.-]*:/i.test(raw)) return String(url).trim();
  try {
    return SAFE_PROTOCOLS.has(new URL(raw).protocol) ? String(url).trim() : fallback;
  } catch {
    return fallback;
  }
}

/** Makes a user-supplied file name safe to store or display. @param {unknown} name */
export function sanitizeFilename(name) {
  const base =
    String(name ?? '')
      .split(/[\\/]/)
      .pop() ?? '';
  const cleaned = base
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f<>:"|?*]/g, '')
    .replace(/^\.+/, '')
    .trim();
  return cleaned.slice(0, 200) || 'file';
}

/** JSON.parse that returns `fallback` instead of throwing. */
export function safeJsonParse(text, fallback = null) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}
