# core/database

Supabase/PostgreSQL used directly.

- `getSupabase()`: shared client, built from validated env vars.
- `runQuery(label, fn)` / `unwrap(result)`: turn `{ data, error }` into data or a typed `DatabaseError`.
- `createTableService(table)`: standard list/getById/create/update/remove.
- `migrations/`: `core_NNN_name.sql`, never edited after release. Modules ship their own numbered migrations.

Rules: every table has row-level security with explicit policies; the browser only ever holds the anon key.
