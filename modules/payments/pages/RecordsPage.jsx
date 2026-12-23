import { useCallback, useEffect, useMemo, useState } from 'react';
import { createRecordsService, normalise } from '../services/recordsService.js';

const FIELDS = [
  ['order_ref', 'text', 'Order'],
  ['amount_cents', 'int', 'Amount (cents)'],
  ['method', 'select:cash,mpesa,card', 'Method'],
  ['reference', 'text', 'Provider reference'],
  ['status', 'select:pending,confirmed,failed', 'Status'],
];
const blank = () =>
  Object.fromEntries(
    FIELDS.map(([n, t]) => [
      n,
      t === 'bool'
        ? false
        : t === 'int'
          ? 0
          : t.startsWith('select:')
            ? t.slice(7).split(',')[0]
            : '',
    ]),
  );

export default function RecordsPage() {
  const service = useMemo(() => createRecordsService(), []);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(async () => setRows(await service.list()), [service]);
  const run = useCallback(async (action) => {
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    run(load);
  }, [run, load]);

  const close = () => {
    setForm(null);
    setConfirming(false);
  };
  const save = (event) => {
    event.preventDefault();
    run(async () => {
      const values = normalise(FIELDS, form);
      await (form.id ? service.update(form.id, values) : service.create(values));
      close();
      await load();
    });
  };
  const remove = () => {
    if (!confirming) return setConfirming(true);
    run(async () => {
      await service.remove(form.id);
      close();
      await load();
    });
  };
  const field = 'w-full rounded border bg-transparent p-2';
  const button = 'rounded border px-3 py-2';

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Payments</h1>
      {error && <p role="alert">{error}</p>}
      {form ? (
        <form onSubmit={save} className="space-y-2">
          {FIELDS.map(([name, type, label]) => (
            <label key={name} className="block">
              {label}
              {type === 'bool' ? (
                <input
                  type="checkbox"
                  checked={form[name]}
                  onChange={(e) => setForm({ ...form, [name]: e.target.checked })}
                  className="ml-2"
                />
              ) : type === 'textarea' ? (
                <textarea
                  className={field}
                  rows={4}
                  value={form[name]}
                  onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                />
              ) : type.startsWith('select:') ? (
                <select
                  className={field}
                  value={form[name]}
                  onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                >
                  {type
                    .slice(7)
                    .split(',')
                    .map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                </select>
              ) : (
                <input
                  className={field}
                  type={type === 'int' ? 'number' : 'text'}
                  value={form[name]}
                  onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                />
              )}
            </label>
          ))}
          <div className="flex gap-2">
            <button className={button}>Save</button>
            <button type="button" className={button} onClick={close}>
              Cancel
            </button>
            {form.id && (
              <button type="button" className={button} onClick={remove}>
                {confirming ? 'Confirm delete' : 'Delete'}
              </button>
            )}
          </div>
        </form>
      ) : (
        <>
          <button className={button} onClick={() => setForm(blank())}>
            Add
          </button>
          <ul className="divide-y">
            {rows.map((row) => (
              <li key={row.id}>
                <button className="w-full py-2 text-left" onClick={() => setForm(row)}>
                  {String(row[FIELDS[0][0]] || (FIELDS[1]?.[0] && row[FIELDS[1][0]]) || row.id)}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
