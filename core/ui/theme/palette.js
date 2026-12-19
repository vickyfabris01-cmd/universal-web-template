// @ts-check
/** Brand palette generation: one base colour becomes a 50-950 scale. The base is the 600 shade. */

export const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** Mix amounts: positive mixes toward white, negative toward black. */
const MIX = {
  50: 0.92,
  100: 0.82,
  200: 0.66,
  300: 0.48,
  400: 0.26,
  500: 0.1,
  600: 0,
  700: -0.18,
  800: -0.34,
  900: -0.48,
  950: -0.68,
};

/** @param {string} hex @returns {[number, number, number]} */
export function hexToRgb(hex) {
  const clean = String(hex).trim().replace(/^#/, '');
  const full = clean.length === 3 ? [...clean].map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`Invalid hex colour: ${hex}`);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** @param {[number, number, number]} rgb @param {number} amount */
function mix([r, g, b], amount) {
  const target = amount >= 0 ? 255 : 0;
  const t = Math.abs(amount);
  return [r, g, b].map((c) => Math.round(c + (target - c) * t));
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours. */
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * @param {string} baseHex
 * @returns {Record<number, string>} shade -> "r g b" triplet
 */
export function generatePalette(baseHex) {
  const base = hexToRgb(baseHex);
  return Object.fromEntries(
    SHADES.map((shade) => [
      shade,
      mix(base, MIX[/** @type {keyof typeof MIX} */ (shade)]).join(' '),
    ]),
  );
}

/** CSS variable map for a palette: { '--brand-600': '31 111 92', ... } @param {string} baseHex */
export function paletteToCssVars(baseHex) {
  return Object.fromEntries(
    Object.entries(generatePalette(baseHex)).map(([shade, rgb]) => [`--brand-${shade}`, rgb]),
  );
}
