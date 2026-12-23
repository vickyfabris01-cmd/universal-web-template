create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null default '',
  customer_email text not null default '',
  total_cents integer not null default 0 check (total_cents >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();
alter table public.orders enable row level security;
grant select, insert, update, delete on public.orders to authenticated;
create policy orders_manage on public.orders for all to authenticated
  using (public.has_permission('orders.manage'))
  with check (public.has_permission('orders.manage'));
