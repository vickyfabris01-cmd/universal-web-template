create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  email text not null default '',
  message text not null default '',
  handled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger contact_messages_updated_at before update on public.contact_messages
  for each row execute function public.set_updated_at();
alter table public.contact_messages enable row level security;
grant select, insert, update, delete on public.contact_messages to authenticated;
create policy contact_messages_manage on public.contact_messages for all to authenticated
  using (public.has_permission('contact.manage'))
  with check (public.has_permission('contact.manage'));
-- Visitors cannot write to the table; they call this function, which validates the input.
create function public.submit_contact_message(p_name text, p_email text, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if length(trim(p_message)) not between 1 and 5000 or p_email !~ '^[^@\s]+@[^@\s]+$' then
    raise exception 'Invalid contact message';
  end if;
  insert into public.contact_messages (name, email, message)
  values (left(trim(p_name), 200), left(trim(p_email), 320), trim(p_message));
end $$;
grant execute on function public.submit_contact_message(text, text, text) to anon, authenticated;
