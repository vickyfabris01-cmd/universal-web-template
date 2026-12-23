import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPagesService } from '../services/pagesService.js';

export default function ContentPage() {
  const service = useMemo(() => createPagesService(), []);
  const [pages, setPages] = useState([]);
  const [draft, setDraft] = useState(null);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  const run = useCallback(async (action) => {
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e.message);
    }
  }, []);
  const load = useCallback(async () => setPages(await service.list()), [service]);
  useEffect(() => {
    run(load);
  }, [run, load]);

  const save = (status) =>
    run(async () => {
      await service.update(draft.id, { title: draft.title, body: draft.body, status });
      setDraft(null);
      await load();
    });
  const [confirming, setConfirming] = useState(false);
  const remove = () => {
    if (!confirming) return setConfirming(true);
    run(async () => {
      await service.remove(draft.id);
      setConfirming(false);
      setDraft(null);
      await load();
    });
  };
  const add = (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    run(async () => {
      await service.create(title);
      setTitle('');
      await load();
    });
  };
  const field = 'w-full rounded border bg-transparent p-2';
  const button = 'rounded border px-3 py-2';

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Content</h1>
      {error && <p role="alert">{error}</p>}
      {draft ? (
        <div className="space-y-2">
          <input
            aria-label="Title"
            className={field}
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <textarea
            aria-label="Body"
            rows={10}
            className={field}
            value={draft.body}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
          />
          <div className="flex gap-2">
            <button className={button} onClick={() => save('draft')}>
              Save draft
            </button>
            <button className={button} onClick={() => save('published')}>
              Publish
            </button>
            <button
              className={button}
              onClick={() => {
                setConfirming(false);
                setDraft(null);
              }}
            >
              Cancel
            </button>
            <button className={button} onClick={remove}>
              {confirming ? 'Confirm delete' : 'Delete'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <form onSubmit={add} className="flex gap-2">
            <input
              aria-label="New page title"
              className={field}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <button className={button}>Add</button>
          </form>
          <ul className="divide-y">
            {pages.map((page) => (
              <li key={page.id}>
                <button className="w-full py-2 text-left" onClick={() => setDraft(page)}>
                  {page.title} ({page.status})
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
