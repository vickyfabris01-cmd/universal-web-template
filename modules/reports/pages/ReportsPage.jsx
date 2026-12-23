import { useEffect, useState } from 'react';
import { getSupabase, runQuery } from '@core/database';

export const money = (cents) =>
  (Number(cents || 0) / 100).toLocaleString(undefined, { minimumFractionDigits: 2 });

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    runQuery('reports.summary', () => getSupabase().rpc('report_summary'))
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  const cards = data && [
    ['Orders', data.orders],
    ['Revenue (confirmed)', money(data.revenue_cents)],
    ['Pending payments', data.pending_payments],
    ['Active products', data.active_products],
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Reports</h1>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {cards && (
        <>
          <dl className="grid grid-cols-2 gap-3">
            {cards.map(([label, value]) => (
              <div key={label} className="rounded border p-3">
                <dt className="text-sm">{label}</dt>
                <dd className="text-xl font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <h2 className="text-lg font-semibold">Orders by status</h2>
          <ul>
            {Object.entries(data.orders_by_status).map(([status, n]) => (
              <li key={status}>
                {status}: {n}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
