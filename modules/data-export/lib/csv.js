// @ts-check
/** Tables the screen offers. Rows are still filtered by each table's own access rules. */
export const EXPORTABLE_TABLES = [
  'products',
  'orders',
  'payments',
  'contact_messages',
  'content_pages',
];

/** @param {unknown} value */
export function cell(value) {
  if (value === null || value === undefined) return '';
  let text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Stops spreadsheet programs from running text that starts like a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** @param {Record<string, unknown>[]} rows */
export function toCsv(rows) {
  if (!rows.length) return '';
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const lines = rows.map((row) => columns.map((c) => cell(row[c])).join(','));
  return [columns.map(cell).join(','), ...lines].join('\r\n') + '\r\n';
}
