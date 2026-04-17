
The user wants `gpavancitizen@gmail.com` to also be a permanent Pro subscriber (in addition to super-admin), so they always have unlimited access to premium features without going through Paddle checkout.

Currently, Pro status is gated by `useSubscription` (client) and `has_active_subscription()` (server SQL function). The cleanest, single-point fix is the same pattern we used for super-admin: bake the email into both layers so it's bypass-proof.

## Plan

**1. Database: update `has_active_subscription()`**

Add a super-user shortcut so the email `gpavancitizen@gmail.com` always returns `true`, regardless of `subscriptions` table contents or environment.

**2. Frontend: update `src/contexts/SubscriptionContext.tsx`**

Add an email check: if `user.email === 'gpavancitizen@gmail.com'`, force `isPro = true` (and treat monthly usage as effectively unlimited so quota banners don't show).

**3. Frontend: update `src/pages/AdminUsers.tsx`**

Show a "Pro (Super)" badge for the super-admin row instead of computing from the subscription, so the admin list reflects reality.

## Files touched

- New migration: alter `has_active_subscription()` SQL function
- `src/contexts/SubscriptionContext.tsx` — email shortcut sets `isPro = true`
- `src/pages/AdminUsers.tsx` — show super-pro badge for the super-admin row

After this, signing in as `gpavancitizen@gmail.com` gives you both permanent admin access and permanent Pro access — no checkout needed, no quota limits, can't be revoked.

