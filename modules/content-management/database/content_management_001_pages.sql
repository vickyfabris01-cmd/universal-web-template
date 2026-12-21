create table public.content_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(trim(title)) > 0),
  body text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger content_pages_updated_at before update on public.content_pages
  for each row execute function public.set_updated_at();
alter table public.content_pages enable row level security;
grant select on public.content_pages to anon;
grant select, insert, update, delete on public.content_pages to authenticated;
create policy content_pages_public on public.content_pages for select to anon, authenticated
  using (status = 'published');
create policy content_pages_manage on public.content_pages for all to authenticated
  using (public.has_permission('content.manage'))
  with check (public.has_permission('content.manage'));
