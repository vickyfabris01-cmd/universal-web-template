create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null default '',
  amount_cents integer not null default 0 check (amount_cents >= 0),
  method text not null default 'cash' check (method in ('cash', 'mpesa', 'card')),
  reference text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();
alter table public.payments enable row level security;
grant select, insert, update, delete on public.payments to authenticated;
create policy payments_manage on public.payments for all to authenticated
  using (public.has_permission('payments.manage'))
  with check (public.has_permission('payments.manage'));
