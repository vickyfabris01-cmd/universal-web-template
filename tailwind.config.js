import { fontFamily } from 'tailwindcss/defaultTheme';

const rgb = (name) => `rgb(var(${name}) / <alpha-value>)`;
const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const brand = Object.fromEntries(shades.map((s) => [s, rgb(`--brand-${s}`)]));
const status = (name) => ({ DEFAULT: rgb(`--${name}`), soft: rgb(`--${name}-soft`) });

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './core/**/*.{js,jsx}',
    './modules/**/*.{js,jsx}',
    './examples/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: { ...brand, DEFAULT: rgb('--brand-600') },
        bg: rgb('--bg'),
        surface: { DEFAULT: rgb('--surface'), muted: rgb('--surface-muted') },
        line: { DEFAULT: rgb('--line'), strong: rgb('--line-strong') },
        fg: { DEFAULT: rgb('--fg'), muted: rgb('--fg-muted'), subtle: rgb('--fg-subtle') },
        success: status('success'),
        warning: status('warning'),
        danger: status('danger'),
        info: status('info'),
      },
      fontFamily: {
        sans: ['var(--font-sans)', ...fontFamily.sans],
        display: ['var(--font-display)', ...fontFamily.sans],
      },
      borderRadius: { control: 'var(--radius-control)', panel: 'var(--radius-panel)' },
      boxShadow: {
        panel: '0 1px 2px rgb(var(--shadow) / 0.06)',
        overlay: '0 12px 32px -8px rgb(var(--shadow) / 0.28)',
      },
      maxWidth: { prose: '68ch' },
    },
  },
  plugins: [],
};
