import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { createPagesService } from '../services/pagesService.js';

export default function PublicPage() {
  const { slug } = useParams();
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let live = true;
    setState({ loading: true });
    createPagesService()
      .getPublished(slug)
      .then((page) => live && setState({ page }))
      .catch(() => live && setState({ failed: true }));
    return () => {
      live = false;
    };
  }, [slug]);

  if (state.loading) return <p className="p-4">Loading…</p>;
  if (state.failed)
    return (
      <p role="alert" className="p-4">
        Could not load this page.
      </p>
    );
  if (!state.page) return <p className="p-4">Page not found.</p>;
  return (
    <article className="mx-auto max-w-2xl space-y-4 p-4">
      <h1 className="text-3xl font-semibold">{state.page.title}</h1>
      <div className="whitespace-pre-wrap">{state.page.body}</div>
    </article>
  );
}
