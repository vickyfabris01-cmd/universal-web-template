-- roles_permissions_002: the two system roles every project starts with.
-- "admin" holds every permission ("*"). "member" holds none; projects add permissions or new roles.

insert into public.roles (key, name, description, is_system)
values
  ('admin', 'Administrator', 'Full access to everything.', true),
  ('member', 'Member', 'Default role for signed-in users.', true)
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_key)
select id, '*' from public.roles where key = 'admin'
on conflict do nothing;
