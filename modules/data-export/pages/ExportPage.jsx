import { useState } from 'react';
import { getSupabase, runQuery } from '@core/database';
import { EXPORTABLE_TABLES, toCsv } from '../lib/csv.js';

const MAX_ROWS = 10000;

export default function ExportPage() {
  const [table, setTable] = useState(EXPORTABLE_TABLES[0]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    setMessage('');
    try {
      const rows = await runQuery('export.fetch', () =>
        getSupabase().from(table).select('*').limit(MAX_ROWS),
      );
      if (!rows.length) return setMessage('Nothing to export.');
      const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
      const link = Object.assign(document.createElement('a'), {
        href: url,
        download: `${table}.csv`,
      });
      link.click();
      URL.revokeObjectURL(url);
      setMessage(
        `Exported ${rows.length} rows${rows.length === MAX_ROWS ? ' (limit reached)' : ''}.`,
      );
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Export data</h1>
      <label className="block">
        Table
        <select
          className="w-full rounded border bg-transparent p-2"
          value={table}
          onChange={(e) => setTable(e.target.value)}
        >
          {EXPORTABLE_TABLES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <button className="rounded border px-3 py-2" disabled={busy} onClick={download}>
        Download CSV
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
