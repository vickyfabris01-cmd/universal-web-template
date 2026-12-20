-- user_management_001: one profile per user, kept in step with auth.users.
-- Requires: core_001 (set_updated_at), roles_permissions_001 (has_permission).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '' check (char_length(full_name) <= 100),
  phone text check (phone is null or char_length(phone) <= 30),
  avatar_url text,
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_status_idx on public.profiles (status);

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep the copy of the email current.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Existing users (created before this migration) get a profile too.
insert into public.profiles (id, email, full_name)
select id, email, coalesce(raw_user_meta_data ->> 'full_name', '') from auth.users
on conflict (id) do nothing;

-- Row-level security -------------------------------------------------------
alter table public.profiles enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_permission('users.read'));

create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- People may edit only their own name, phone and avatar. Status changes go through set_user_status().
revoke all on public.profiles from anon;
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

-- Suspend or reactivate an account. Also bans (or unbans) the login itself.
create or replace function public.set_user_status(target uuid, new_status text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.has_permission('users.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if new_status not in ('active', 'suspended') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  if target = auth.uid() then
    raise exception 'you cannot change your own account status' using errcode = '42501';
  end if;
  -- Only a full administrator may suspend another full administrator.
  if exists (
    select 1 from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    where ur.user_id = target and rp.permission_key = '*'
  ) and not public.has_permission('*') then
    raise exception 'only an administrator can change an administrator' using errcode = '42501';
  end if;

  update public.profiles set status = new_status where id = target;
  update auth.users
    set banned_until = case when new_status = 'suspended' then 'infinity'::timestamptz else null end
    where id = target;
end;
$$;

revoke all on function public.set_user_status(uuid, text) from public;
grant execute on function public.set_user_status(uuid, text) to authenticated;
