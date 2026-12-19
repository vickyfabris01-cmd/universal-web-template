// @ts-check
/**
 * Documented design tokens. The values live in core/ui/styles/index.css and tailwind.config.js;
 * this file is the reference other code (and the showcase page) reads from.
 */
export const breakpoints = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };

export const semanticColors = [
  { name: 'bg', use: 'Page background' },
  { name: 'surface', use: 'Cards, inputs, panels' },
  { name: 'surface-muted', use: 'Subtle fills, table headers, hover' },
  { name: 'line', use: 'Hairline borders and dividers' },
  { name: 'line-strong', use: 'Input borders' },
  { name: 'fg', use: 'Primary text' },
  { name: 'fg-muted', use: 'Secondary text' },
  { name: 'fg-subtle', use: 'Hints, placeholders' },
  { name: 'brand-600', use: 'Primary actions and links' },
  { name: 'success', use: 'Success status' },
  { name: 'warning', use: 'Warning status' },
  { name: 'danger', use: 'Errors and destructive actions' },
  { name: 'info', use: 'Neutral information' },
];

export const radii = { control: 'Buttons, inputs, menus', panel: 'Cards, dialogs, panels' };
