# Roles and permissions

Configurable roles, permission checks for routes and UI, and database-enforced access.

## Concepts

- A **permission** is a text key such as `users.read`. Modules declare theirs in `module.json` and `index.js`.
- A **role** is a named set of permissions. Admins create roles in the app; two system roles ship: `admin` (`*`) and `member` (none).
- Keys support wildcards: `users.*` grants everything under `users`; `*` grants everything.
- **Enforcement happens in three places:** route guards and `can()` (convenience), and the database function `has_permission()` used in row-level security policies (the real boundary).

## Using it

```jsx
const { can } = useAccess();          // from @core/routing
{can('users.manage') && <Button>Suspend</Button>}

// route definition
{ path: 'users', access: 'protected', permission: 'users.read', ... }

// SQL policy
create policy "..." on public.things for select to authenticated using (public.has_permission('things.read'));
```

Resource-level rules: `canOnResource(can, 'documents.edit', { ownerId, userId })` allows anyone with the permission, or the owner.

## Public API

`RolesProvider`, `UserRolesDialog`, `createRolesService`, `createPermissionChecker`, `permissionMatches`, `canAny`, `canAll`, `canOnResource`.

## Safety rules built into the SQL

- Roles are created and updated through `create_role` / `update_role` (atomic, permission-checked).
- System roles cannot be edited or deleted.
- Only someone holding `*` can create or assign a role containing `*`.
- The last administrator cannot be removed.
- `roles.manage` and `roles.assign` together allow granting any permission: give them only to administrators.

## First administrator

See the setup step in `module.json` (one SQL statement in the Supabase SQL editor).
