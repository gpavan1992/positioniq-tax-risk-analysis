-- Service role bypasses RLS by design. The explicit service-role policies are redundant
-- and trip the "always true" linter. Drop them; regular users have no write policies and
-- therefore cannot insert/update/delete. Webhook handlers use the service-role key so they
-- continue to bypass RLS as intended.

drop policy if exists "Service role inserts subscriptions" on public.subscriptions;
drop policy if exists "Service role updates subscriptions" on public.subscriptions;
drop policy if exists "Service role deletes subscriptions" on public.subscriptions;

drop policy if exists "Service role inserts usage" on public.monthly_usage;
drop policy if exists "Service role updates usage" on public.monthly_usage;
drop policy if exists "Service role deletes usage" on public.monthly_usage;