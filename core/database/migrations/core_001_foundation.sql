-- core_001: foundation helpers shared by every module.
-- Migration rules: numbered per owner (core_001, auth_001, ...), never edited after release,
-- ordered across modules by the dependency graph. Fixes go in a new migration.

create extension if not exists pgcrypto;

-- Keeps an "updated_at" column current. Attach with:
--   create trigger set_updated_at before update on <table>
--   for each row execute function public.set_updated_at();
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Convention: every table in the public schema enables row-level security and ships explicit
-- policies in the same migration that creates it. No table is ever left without RLS.
