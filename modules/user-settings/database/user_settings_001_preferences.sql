-- user_settings_001: one row of preferences per user.
-- Requires: core_001 (set_updated_at).

create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text check (theme in ('light', 'dark', 'system')),
  notifications jsonb not null default '{}'::jsonb check (pg_column_size(notifications) <= 8192),
  settings jsonb not null default '{}'::jsonb check (pg_column_size(settings) <= 16384),
  updated_at timestamptz not null default now()
);

create trigger set_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

create policy user_preferences_select on public.user_preferences for select to authenticated using (user_id = auth.uid());
create policy user_preferences_insert on public.user_preferences for insert to authenticated with check (user_id = auth.uid());
create policy user_preferences_update on public.user_preferences for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy user_preferences_delete on public.user_preferences for delete to authenticated using (user_id = auth.uid());

revoke all on public.user_preferences from anon;
