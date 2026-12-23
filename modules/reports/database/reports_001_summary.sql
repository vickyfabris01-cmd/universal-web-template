-- One call returns every figure the report screen shows. Access is checked inside.
create function public.report_summary() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_permission('reports.read') then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'orders', (select count(*) from public.orders),
    'orders_by_status', coalesce(
      (select jsonb_object_agg(status, n) from
        (select status, count(*) as n from public.orders group by status) s), '{}'::jsonb),
    'revenue_cents', (select coalesce(sum(amount_cents), 0) from public.payments where status = 'confirmed'),
    'pending_payments', (select count(*) from public.payments where status = 'pending'),
    'active_products', (select count(*) from public.products where active)
  );
end $$;
revoke all on function public.report_summary() from public, anon;
grant execute on function public.report_summary() to authenticated;
