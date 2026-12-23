create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger notifications_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();
alter table public.notifications enable row level security;
grant select, insert, update, delete on public.notifications to authenticated;
create policy notifications_manage on public.notifications for all to authenticated
  using (public.has_permission('notifications.manage'))
  with check (public.has_permission('notifications.manage'));
create policy notifications_own_read on public.notifications for select to authenticated
  using (user_id = auth.uid());
