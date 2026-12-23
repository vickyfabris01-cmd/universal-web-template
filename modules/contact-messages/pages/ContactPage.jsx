import { useState } from 'react';
import { getSupabase, runQuery } from '@core/database';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [state, setState] = useState('idle');
  const submit = async (event) => {
    event.preventDefault();
    setState('sending');
    try {
      await runQuery('contact.send', () =>
        getSupabase().rpc('submit_contact_message', {
          p_name: form.name,
          p_email: form.email,
          p_message: form.message,
        }),
      );
      setState('sent');
    } catch {
      setState('failed');
    }
  };
  if (state === 'sent') return <p className="p-4">Thank you, we received your message.</p>;
  const field = 'w-full rounded border bg-transparent p-2';
  return (
    <form onSubmit={submit} className="mx-auto max-w-lg space-y-2 p-4">
      <h1 className="text-2xl font-semibold">Contact us</h1>
      {state === 'failed' && <p role="alert">Could not send your message. Please try again.</p>}
      <label className="block">
        Name
        <input
          required
          className={field}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </label>
      <label className="block">
        Email
        <input
          required
          type="email"
          className={field}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </label>
      <label className="block">
        Message
        <textarea
          required
          rows={5}
          className={field}
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
        />
      </label>
      <button className="rounded border px-3 py-2" disabled={state === 'sending'}>
        Send
      </button>
    </form>
  );
}
