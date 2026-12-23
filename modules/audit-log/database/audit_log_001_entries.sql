create table public.audit_entries (
  id bigint generated always as identity primary key,
  table_name text not null,
  action text not null,
  actor uuid,
  record jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.audit_entries enable row level security;
revoke all on public.audit_entries from anon, authenticated;
grant select on public.audit_entries to authenticated;
create policy audit_entries_read on public.audit_entries for select to authenticated
  using (public.has_permission('audit.read'));

create or replace function public.record_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_entries (table_name, action, actor, record)
  values (tg_table_name, tg_op, auth.uid(),
    to_jsonb(case when tg_op = 'DELETE' then old else new end));
  return null;
end $$;

create trigger audit_roles after insert or update or delete on public.roles
  for each row execute function public.record_audit();
create trigger audit_user_roles after insert or update or delete on public.user_roles
  for each row execute function public.record_audit();
