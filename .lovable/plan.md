
The user is saying they don't have a way to actually log in as admin themselves (no password / no touch point), so they want `gpavancitizen@gmail.com` to be a permanent, hardcoded super-admin that always has access to both `/admin/users` and `/admin/intelligence` regardless of what's in the `user_roles` table.

Currently, admin gating happens in three places:
1. `useIsAdmin` hook → reads `user_roles` table client-side
2. `admin-users` edge function → calls `has_role()` RPC server-side
3. RLS policies on `jurisdiction_intelligence`, `user_roles`, `intelligence_audit_log` → use `has_role(auth.uid(), 'admin')` server-side

To make `gpavancitizen@gmail.com` an unbreakable super-admin, the cleanest fix is at the database level: update the `has_role()` SQL function so it returns `true` whenever the calling user's email is `gpavancitizen@gmail.com` AND the requested role is `admin`. That single change cascades everywhere — RLS policies, the edge function's `has_role` check, and the client-side `useIsAdmin` will all automatically treat that email as admin without needing a row in `user_roles`.

I'll also update `useIsAdmin` so it falls back to checking the user's email client-side (since it currently queries `user_roles` directly, not `has_role()`). And I'll update the admin-users edge function's "demote" guard so the super-admin can't be demoted by anyone (the email-based override means demotion would be a no-op anyway, but it's clearer to block it explicitly).

## Plan

**1. Migration: make `has_role()` recognize the super-admin email**

Update the `public.has_role(_user_id, _role)` function so that when `_role = 'admin'` and the user's email in `auth.users` is `gpavancitizen@gmail.com`, it returns `true` even if no row exists in `user_roles`. Existing role lookups continue to work for everyone else.

**2. Update `src/hooks/useIsAdmin.ts`**

This hook currently queries `user_roles` directly, bypassing `has_role()`. Add an email check: if `user.email === 'gpavancitizen@gmail.com'`, set `isAdmin = true` immediately without hitting the DB.

**3. Update `supabase/functions/admin-users/index.ts`**

In the `demote` action, block demotion of the super-admin email (return a friendly error: "Cannot demote the super-admin account").

**4. Optional UI touch (for clarity)**

In `src/pages/AdminUsers.tsx`, when rendering the super-admin row, disable the Demote button with a tooltip-style title saying "Super-admin account — cannot be demoted". Small change, prevents confusion.

## Files touched

- New migration: alter `has_role()` SQL function
- `src/hooks/useIsAdmin.ts` — email shortcut
- `supabase/functions/admin-users/index.ts` — block demoting super-admin
- `src/pages/AdminUsers.tsx` — disable Demote button for super-admin row

After this, you can sign in with `gpavancitizen@gmail.com` (using "Forgot password" on `/auth` to set a password if needed) and you'll always have full admin access to both admin pages, with no risk of being locked out.

