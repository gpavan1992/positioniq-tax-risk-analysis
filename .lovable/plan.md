
I investigated the blank page and the issue is on the frontend, not the billing backend:

- The `get-customer-portal` backend call is succeeding and returns a valid portal URL.
- The blank tab opens correctly.
- The failure happens immediately after that in `src/pages/Account.tsx`, where the code opens `about:blank`, sets `portalWindow.opener = null`, then tries `portalWindow.location.replace(data.url)`.
- Session replay shows the browser error: the current window no longer has permission to navigate that popup, which is why the new tab stays blank.

Plan

1. Fix the redirect logic in `src/pages/Account.tsx`
   - Remove the `portalWindow.opener = null` step before redirecting.
   - Keep the current “open a blank tab first” pattern so popup blockers are still avoided.
   - Redirect the already-opened tab only after the billing URL is returned.

2. Harden the user flow
   - Keep the loading state on the button.
   - Only close the blank tab when there is a real failure.
   - Keep a clean toast message for true failures like missing popup permission or missing portal URL.

3. Add a safe fallback if needed
   - If preview sandboxing still causes issues after the redirect change, add a tiny same-origin redirect page/route that opens first and then redirects itself to the billing portal from inside that tab.

4. Verify the full path
   - Test `/account` end-to-end in preview.
   - Confirm “Manage Billing” opens the external billing portal in a separate tab instead of leaving `about:blank`.
   - Sanity-check that the Pro CTA on `/pricing` still routes users to `/account` as expected.

Technical details

- Primary file to update: `src/pages/Account.tsx`
- Possible fallback addition only if needed: a small redirect route/page in `src/pages` plus route registration in `src/App.tsx`
- No database changes expected
- No backend changes expected unless the fallback route is unnecessary and the one-line client fix resolves it
