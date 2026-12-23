create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  sku text not null unique check (length(trim(sku)) > 0),
  price_cents integer not null default 0 check (price_cents >= 0),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();
alter table public.products enable row level security;
grant select, insert, update, delete on public.products to authenticated;
create policy products_manage on public.products for all to authenticated
  using (public.has_permission('products.manage'))
  with check (public.has_permission('products.manage'));
