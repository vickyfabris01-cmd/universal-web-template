-- roles_permissions_001: roles, role permissions, user roles and the access-check function.
-- Permissions are plain text keys ("users.read", "billing.*", "*"). They are declared in module code
-- and stored here only as role grants, so there is no permissions table to keep in sync.

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_-]{1,39}$'),
  name text not null check (char_length(name) between 1 and 80),
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_key text not null check (permission_key ~ '^(\*|[a-z][a-z0-9-]*\.(\*|[a-z0-9_-]+))$'),
  primary key (role_id, permission_key)
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete cascade,
  assigned_by uuid references auth.users (id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create index user_roles_role_id_idx on public.user_roles (role_id);

create trigger set_updated_at before update on public.roles
  for each row execute function public.set_updated_at();

-- True when the signed-in user holds `permission`, directly, through "area.*", or through "*".
create or replace function public.has_permission(permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    where ur.user_id = auth.uid()
      and (
        rp.permission_key = permission
        or rp.permission_key = '*'
        or (right(rp.permission_key, 2) = '.*'
            and starts_with(permission, left(rp.permission_key, length(rp.permission_key) - 1)))
      )
  );
$$;

-- Every permission key the signed-in user holds (the app expands wildcards on the client).
create or replace function public.my_permissions()
returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select distinct rp.permission_key
  from public.user_roles ur
  join public.role_permissions rp on rp.role_id = ur.role_id
  where ur.user_id = auth.uid();
$$;

-- A role that grants "*" may only be assigned by someone who already holds "*".
create or replace function public.can_assign_role(target_role uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_permission('roles.assign')
    and (
      not exists (select 1 from public.role_permissions where role_id = target_role and permission_key = '*')
      or public.has_permission('*')
    );
$$;

-- Atomic role creation and update (role row and its permissions change together).
create or replace function public.create_role(role_key text, role_name text, role_description text, permission_keys text[])
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare new_id uuid;
begin
  if not public.has_permission('roles.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if '*' = any(permission_keys) and not public.has_permission('*') then
    raise exception 'only an administrator can create a role with all permissions' using errcode = '42501';
  end if;
  insert into public.roles (key, name, description) values (role_key, role_name, role_description) returning id into new_id;
  insert into public.role_permissions (role_id, permission_key)
    select new_id, distinct_key from (select distinct unnest(permission_keys) as distinct_key) k;
  return new_id;
end;
$$;

create or replace function public.update_role(target_role uuid, role_name text, role_description text, permission_keys text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_permission('roles.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if exists (select 1 from public.roles where id = target_role and is_system) then
    raise exception 'system roles cannot be changed' using errcode = '42501';
  end if;
  if '*' = any(permission_keys) and not public.has_permission('*') then
    raise exception 'only an administrator can grant all permissions' using errcode = '42501';
  end if;
  update public.roles set name = role_name, description = role_description where id = target_role;
  delete from public.role_permissions where role_id = target_role;
  insert into public.role_permissions (role_id, permission_key)
    select target_role, distinct_key from (select distinct unnest(permission_keys) as distinct_key) k;
end;
$$;

-- Never leave the system without an administrator.
create or replace function public.prevent_last_admin_removal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare admin_id uuid;
begin
  select id into admin_id from public.roles where key = 'admin';
  if old.role_id = admin_id
     and not exists (select 1 from public.user_roles where role_id = admin_id and user_id <> old.user_id) then
    raise exception 'cannot remove the last administrator' using errcode = '42501';
  end if;
  return old;
end;
$$;

create trigger keep_one_admin before delete on public.user_roles
  for each row execute function public.prevent_last_admin_removal();

-- Row-level security -------------------------------------------------------
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;

-- Anyone signed in can read role definitions (needed to show role names). Changes go through
-- create_role / update_role, so there are no insert or update policies for roles or role_permissions.
create policy roles_select on public.roles for select to authenticated using (true);
create policy role_permissions_select on public.role_permissions for select to authenticated using (true);
create policy roles_delete on public.roles for delete to authenticated
  using (public.has_permission('roles.manage') and not is_system);

create policy user_roles_select on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_permission('roles.read') or public.has_permission('roles.assign'));
create policy user_roles_insert on public.user_roles for insert to authenticated
  with check (public.can_assign_role(role_id) and assigned_by = auth.uid());
create policy user_roles_delete on public.user_roles for delete to authenticated
  using (public.has_permission('roles.assign'));

revoke all on function public.has_permission(text) from public;
revoke all on function public.my_permissions() from public;
revoke all on function public.can_assign_role(uuid) from public;
revoke all on function public.create_role(text, text, text, text[]) from public;
revoke all on function public.update_role(uuid, text, text, text[]) from public;
grant execute on function public.has_permission(text) to anon, authenticated;
grant execute on function public.my_permissions() to authenticated;
grant execute on function public.can_assign_role(uuid) to authenticated;
grant execute on function public.create_role(text, text, text, text[]) to authenticated;
grant execute on function public.update_role(uuid, text, text, text[]) to authenticated;
