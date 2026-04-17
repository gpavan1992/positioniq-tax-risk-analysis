

## What I found

There are only two places in the app where Pro users can "manage billing":

1. **`/account`** — already uses the robust pattern (open blank tab → call edge function → navigate the tab to portal URL).
2. **`/pricing`** — for Pro users, the CTA reads "You're on Pro · Manage Billing" but it just routes to `/account`. The user must click again on `/account` to actually open the portal. Two clicks for one intent.

No other surfaces invoke `get-customer-portal`.

## Plan

### 1. Extract the portal-opening logic into a small reusable hook

Create `src/hooks/useBillingPortal.ts` that exports `useBillingPortal()` returning `{ openPortal, loading }`. It encapsulates the exact pattern that already works on `/account`:

- Open `about:blank` synchronously inside the click handler (preserves the user gesture so popup blockers don't fire).
- Call `supabase.functions.invoke("get-customer-portal")`.
- On success: set `portalWindow.location.href = data.url` and `focus()`.
- On failure: close the blank tab and surface a toast via `useToast`.
- Track `loading` for button state.

This avoids duplicating the careful sequencing logic and makes future "manage billing" entry points trivial to add correctly.

### 2. Update `src/pages/Account.tsx`

Replace the inline `openPortal` + `portalLoading` state with `const { openPortal, loading: portalLoading } = useBillingPortal()`. Behavior identical for the user.

### 3. Update `src/pages/Pricing.tsx`

For Pro users, change the "You're on Pro · Manage Billing" button to call `openPortal()` directly using the same hook, instead of navigating to `/account`. Add a spinner state when loading, matching the Account page button. Keep the same visual styling.

### 4. Verification

- `/account` → Manage Billing still opens portal in a new tab (regression check).
- `/pricing` as a Pro user → Manage Billing button opens portal directly in a new tab, no detour through `/account`.
- Free users on `/pricing` are unaffected (still see Upgrade CTA).
- Toast appears if popups are blocked or the function errors.

### Files touched

- New: `src/hooks/useBillingPortal.ts`
- Edit: `src/pages/Account.tsx` (use the hook)
- Edit: `src/pages/Pricing.tsx` (use the hook on the Pro CTA)

No backend, database, or auth changes.

