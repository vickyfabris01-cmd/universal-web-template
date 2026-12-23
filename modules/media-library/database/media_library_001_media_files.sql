create table public.media_files (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  url text not null default '',
  kind text not null default 'image' check (kind in ('image', 'video', 'document', 'other')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger media_files_updated_at before update on public.media_files
  for each row execute function public.set_updated_at();
alter table public.media_files enable row level security;
grant select, insert, update, delete on public.media_files to authenticated;
create policy media_files_manage on public.media_files for all to authenticated
  using (public.has_permission('media.manage'))
  with check (public.has_permission('media.manage'));
