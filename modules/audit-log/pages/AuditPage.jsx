import { useEffect, useState } from 'react';
import { getSupabase, runQuery } from '@core/database';

export default function AuditPage() {
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    runQuery('audit.list', () =>
      getSupabase().from('audit_entries').select('*').order('id', { ascending: false }).limit(100),
    )
      .then(setEntries)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Audit log</h1>
      <p>Latest 100 changes.</p>
      {error && <p role="alert">{error}</p>}
      <ul className="divide-y">
        {entries.map((entry) => (
          <li key={entry.id} className="py-2">
            {new Date(entry.created_at).toLocaleString()}: {entry.action} on {entry.table_name} by{' '}
            {entry.actor ?? 'system'}
            <pre className="overflow-x-auto text-xs">{JSON.stringify(entry.record)}</pre>
          </li>
        ))}
      </ul>
    </div>
  );
}
